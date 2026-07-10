-- Passenger "Request a Ride" waitlist: when a passenger searches and finds
-- zero matching rides, they can create a standing request that drivers can
-- browse and choose to fulfill by posting a normal ride, instead of hitting
-- a dead-end empty search result.
--
-- Deliberately NOT reusing ride_offers: ride_offers.ride_id is NOT NULL
-- REFERENCES rides(id), and its INSERT policy further requires the
-- referenced ride to already exist with a matching driver_id - an offer
-- structurally cannot exist without a real posted ride. A request, by
-- definition, exists because no ride does yet, so it needs its own table.
--
-- Fulfilling a request does NOT touch payment or create a trip directly -
-- it just links the request to whatever normal `rides` row the driver
-- posts for it. The passenger then books and pays through the existing,
-- already-hardened search -> PaymentConfirmation -> createPaymentIntent ->
-- confirmRideOffer flow. Re-implementing an "instant fulfillment" path that
-- also touches Stripe would duplicate the money-handling logic already in
-- accept_ride_offer_as()/revert_offer_payment_failure() - the highest-risk
-- kind of bug to get subtly wrong twice.

CREATE TABLE ride_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  passenger_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  from_location TEXT NOT NULL,
  to_location TEXT NOT NULL,
  desired_departure_time TIMESTAMP NOT NULL,
  seats_requested INTEGER NOT NULL DEFAULT 1 CHECK (seats_requested > 0),
  max_price_per_seat DECIMAL(10,2) NOT NULL CHECK (max_price_per_seat > 0),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'fulfilled', 'cancelled', 'expired')),
  fulfilled_by_ride_id UUID REFERENCES rides(id) ON DELETE SET NULL,
  expires_at TIMESTAMP NOT NULL DEFAULT (CURRENT_TIMESTAMP + INTERVAL '7 days'),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE ride_requests ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_ride_requests_passenger ON ride_requests(passenger_id);
CREATE INDEX idx_ride_requests_open ON ride_requests(status, expires_at) WHERE status = 'open';

-- Passenger manages their own requests directly from the client - no
-- payment is involved at creation time (unlike ride_offers), so unlike that
-- table this needs no Edge Function/service-role indirection.
CREATE POLICY "Passengers manage their own requests" ON ride_requests
  FOR ALL USING (passenger_id = auth.uid()) WITH CHECK (passenger_id = auth.uid());

-- Any driver can browse open requests market-wide - mirrors
-- get_driver_city_demand()'s "not personalized, not per-driver" precedent
-- (20240727000001_driver_city_demand_rpc.sql). Written fresh rather than
-- copied from trips' known-broken auth.uid()-vs-driver_id policy (see
-- get-driver-trips/index.ts's header comment), so this one is correct from
-- the start.
CREATE POLICY "Drivers can view open requests" ON ride_requests
  FOR SELECT USING (
    status = 'open' AND EXISTS (SELECT 1 FROM drivers WHERE user_id = auth.uid())
  );

-- Links a request to the ride a driver posted for it. Payment-free - just a
-- status/foreign-key update - so it's safe to grant directly to
-- authenticated (matches hide_trip_for_self()'s convention: SECURITY
-- DEFINER, re-verifies the caller's ownership server-side rather than
-- trusting a client-supplied id alone).
CREATE FUNCTION public.fulfill_ride_request(p_request_id UUID, p_ride_id UUID)
RETURNS ride_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_request ride_requests%ROWTYPE;
BEGIN
  SELECT * INTO v_request FROM ride_requests WHERE id = p_request_id AND status = 'open' FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not open or not found' USING ERRCODE = 'P0002';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM rides r JOIN drivers d ON d.id = r.driver_id
    WHERE r.id = p_ride_id AND d.user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Not authorized to fulfill with this ride' USING ERRCODE = '42501';
  END IF;

  UPDATE ride_requests SET status = 'fulfilled', fulfilled_by_ride_id = p_ride_id, updated_at = now()
    WHERE id = p_request_id RETURNING * INTO v_request;
  RETURN v_request;
END;
$$;

-- REVOKE from PUBLIC alone is not enough on this project - schema-level
-- default privileges separately grant EXECUTE on new public-schema
-- functions directly to anon/authenticated/service_role at creation time
-- (confirmed the hard way in 20240727000001_driver_city_demand_rpc.sql).
-- Must revoke from anon explicitly too.
REVOKE ALL ON FUNCTION public.fulfill_ride_request(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fulfill_ride_request(UUID, UUID) TO authenticated;
