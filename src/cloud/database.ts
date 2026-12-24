import type {
  CommunityData,
  Enrollment,
  Friendship,
  Group,
  Like,
  Membership,
  Message,
  Person,
  Post,
  Reply,
} from '../community/types';

// Restrict writes in the SDK as well as in SQL. The returned RPC aggregate
// uses the same shapes as the local reducer. Timestamps are server-assigned.
type Table<Row, Insert = Row, Update = never> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};
type Created<Row> = Table<Row, Omit<Row, 'created_at'>>;
export type AthleteProfile = Omit<Person, 'verified'>;
export type Database = {
  public: {
    Tables: {
      athlete_snapshots: Table<
        { athlete_id: string; payload: unknown; revision: number; updated_at: string },
        never
      >;
      athletes: Table<Person, AthleteProfile, AthleteProfile>;
      friendships: Table<Friendship, Friendship, Pick<Friendship, 'accepted'>>;
      community_groups: Table<Group>;
      memberships: Table<Membership, Membership, Pick<Membership, 'approved'>>;
      posts: Created<Post>;
      likes: Table<Like>;
      replies: Created<Reply>;
      messages: Created<Message>;
      enrollments: Table<Enrollment, Enrollment, Enrollment>;
    };
    Views: Record<never, never>;
    Functions: {
      save_snapshot: {
        Args: { account_id: string; snapshot: unknown; expected_revision: number };
        Returns: number;
      };
      read_community: { Args: never; Returns: CommunityData };
    };
  };
};
