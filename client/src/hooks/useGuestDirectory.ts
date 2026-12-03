import { guestDirectory, type GuestProfile } from "@shared/guest-data";

/**
 * Every guest, on the first render. The directory is part of the bundle (the snapshot of the
 * pinned Open Context release), so there is nothing to wait for: the build writes the guest pages
 * out as HTML with their content in place, and the browser picks the same content up.
 */
export function useGuestDirectory(): { guests: GuestProfile[] } {
  return { guests: guestDirectory() };
}
