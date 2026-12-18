/** Allow interactive storage only after the two additional tables have been provisioned. */
export const liveSharing = process.env.NEXT_PUBLIC_LATECH_PREVIEW === '1' || process.env.NEXT_PUBLIC_LATECH_SHARING === '1';
