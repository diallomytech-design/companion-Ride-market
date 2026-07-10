import { useRef, useState } from 'react';
import { Audio } from 'expo-av';
import { uploadTripRecordingSegment } from '@companion/shared';

// Wraps expo-av's Audio.Recording for the v1 driver-only trip safety
// recording feature (see 20240731000001_trip_recording_safety.sql). Records
// locally to the device while the trip is 'ongoing', then uploads the
// completed file to the private trip-recordings bucket and finalizes its
// metadata row on stop() - there is no live streaming/chunked upload in v1,
// the whole segment uploads once recording ends.
//
// Real constraint, not silently worked around: iOS suspends a backgrounded
// app's microphone access unless the app declares the `audio` background
// mode, which needs App Store review justification for a non-media-playback
// use case. This hook makes no promise about recording continuing while the
// app is backgrounded - it only records while the app is foregrounded and
// this screen's recording is active.
export function useTripRecording() {
  const recordingRef = useRef<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  const start = async (): Promise<{ error: string | null }> => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        return { error: 'microphone_permission_denied' };
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setIsRecording(true);
      return { error: null };
    } catch (error) {
      console.error('Failed to start trip recording:', error);
      return { error: 'start_failed' };
    }
  };

  // Stops local recording and uploads the completed segment. Best-effort:
  // the trip's status transition (already committed by the caller before
  // this runs) is never blocked or rolled back by an upload failure - a
  // driver's trip must never get stuck because a recording upload failed.
  const stop = async (tripId: string): Promise<void> => {
    const recording = recordingRef.current;
    recordingRef.current = null;
    setIsRecording(false);
    if (!recording) return;

    try {
      const statusBefore = await recording.getStatusAsync();
      await recording.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });

      const uri = recording.getURI();
      if (!uri) {
        console.error('Trip recording stopped but produced no file URI');
        return;
      }

      const durationSeconds = Math.round((statusBefore.durationMillis ?? 0) / 1000);

      const { error } = await uploadTripRecordingSegment(tripId, 'driver', uri, durationSeconds);
      if (error) {
        console.error('Failed to upload trip recording segment:', error);
      }
    } catch (error) {
      console.error('Failed to stop/upload trip recording:', error);
    }
  };

  return { isRecording, start, stop };
}
