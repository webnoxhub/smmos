export type PublishInput = {
  platform: string;
  caption: string;
  hashtags: string;
  media: { url: string; mime: string }[];
  account: { id: string; external_id: string | null; display_name: string; connected_via: string } | null;
};

/**
 * temporary: try again later (network, rate limit)
 * needs_action: the account must be reconnected or the post fixed
 * manual: this platform or account cannot auto publish
 */
export type PublishResult =
  | { kind: "published"; externalId: string }
  | { kind: "temporary"; message: string }
  | { kind: "needs_action"; message: string }
  | { kind: "manual"; message: string };

export interface PlatformAdapter {
  platform: string;
  /** Needs a connected account with real API access and the platform app keys set on the server. */
  canAutoPublish(account: PublishInput["account"]): boolean;
  publish(input: PublishInput): Promise<PublishResult>;
}
