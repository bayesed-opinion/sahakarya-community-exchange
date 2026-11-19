export type Role = 'member' | 'volunteer' | 'admin'
export type MemberType = 'student' | 'resident' | 'staff' | 'artisan' | 'shg'
export type Kind = 'item' | 'skill' | 'product'
export type Mode = 'give' | 'lend' | 'sell' | 'service'
export type ListingStatus = 'available' | 'reserved' | 'completed' | 'withdrawn'
export type ExchangeStatus = 'requested' | 'accepted' | 'completed' | 'declined' | 'cancelled'
export type ExchangeType = 'give' | 'lend' | 'sell' | 'service' | 'product_sale'
export type MaterialType = 'paper' | 'cloth' | 'plastic' | 'ewaste' | 'other'
export type BatchStatus = 'collected' | 'with_maker' | 'converted'

export interface Profile {
  id: string
  user_id: string | null
  full_name: string
  member_type: MemberType
  locality: string | null
  college_id_no: string | null
  bio: string | null
  role: Role
  verified: boolean
  added_by: string | null
  is_sample: boolean
  created_at: string
}

export interface Listing {
  id: string
  owner_id: string
  kind: Kind
  mode: Mode
  category: string
  title: string
  description: string | null
  condition: 'new' | 'good' | 'fair' | 'needs_repair' | null
  photo_url: string | null
  price: number
  replacement_value: number
  weight_kg: number
  material_cost: number
  platform_fee: number
  made_from_batch: string | null
  status: ListingStatus
  created_by: string | null
  is_sample: boolean
  created_at: string
  owner?: Pick<Profile, 'id' | 'full_name' | 'member_type' | 'verified' | 'locality'>
}

export interface Request {
  id: string
  requester_id: string
  kind: Kind
  category: string
  title: string
  description: string | null
  max_budget: number
  status: 'open' | 'matched' | 'fulfilled' | 'closed'
  created_by: string | null
  is_sample: boolean
  created_at: string
  requester?: Pick<Profile, 'id' | 'full_name' | 'member_type' | 'verified' | 'locality'>
}

export interface Exchange {
  id: string
  listing_id: string | null
  request_id: string | null
  provider_id: string
  receiver_id: string
  exchange_type: ExchangeType
  replacement_value: number
  amount_paid: number
  maker_earning: number
  weight_kg: number
  message: string | null
  status: ExchangeStatus
  initiated_by: string | null
  logged_by: string | null
  is_sample: boolean
  created_at: string
  accepted_at: string | null
  completed_at: string | null
  listing?: Pick<Listing, 'id' | 'title' | 'kind' | 'photo_url'> | null
  request?: Pick<Request, 'id' | 'title'> | null
  provider?: Pick<Profile, 'id' | 'full_name'>
  receiver?: Pick<Profile, 'id' | 'full_name'>
}

export interface MaterialBatch {
  id: string
  donor_id: string | null
  material_type: MaterialType
  description: string | null
  weight_kg: number
  maker_id: string | null
  status: BatchStatus
  photo_url: string | null
  logged_by: string | null
  is_sample: boolean
  created_at: string
  converted_at: string | null
  donor?: Pick<Profile, 'id' | 'full_name'> | null
  maker?: Pick<Profile, 'id' | 'full_name'> | null
}

export interface SevaHours {
  id: string
  volunteer_id: string
  activity: string
  hours: number
  served_on: string
  approved: boolean
  is_sample: boolean
  created_at: string
  volunteer?: Pick<Profile, 'id' | 'full_name'>
}

export interface ImpactStats {
  members: number
  verified_members: number
  members_by_type: Record<string, number>
  items_listed: number
  skills_listed: number
  products_listed: number
  requests_posted: number
  requests_fulfilled: number
  exchanges_completed: number
  exchanges_by_type: Record<string, number>
  money_saved: number
  income_earned: number
  material_collected_kg: number
  batches_converted: number
  waste_diverted_kg: number
  seva_hours: number
  values: {
    aparigraha: { gives: number; value_given: number }
    seva: { hours: number; volunteers: number }
    cooperation: { lends: number; connections: number }
    dignity_of_labour: { jobs: number; income: number }
    integrity: { kept: number; broken: number }
  }
}
