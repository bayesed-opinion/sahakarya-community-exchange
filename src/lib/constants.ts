import type { Kind, MaterialType, MemberType, Mode } from './types'

export type Label = { en: string; bn: string }

/** Anchor institution shown across the app. */
export const COLLEGE: Label = {
  en: 'Prasanta Chandra Mahalanobis Mahavidyalaya · Bonhooghly',
  bn: 'প্রশান্তচন্দ্র মহলানবিশ মহাবিদ্যালয় · বনহুগলি',
}

export const CATEGORIES: Record<Kind, Record<string, Label>> = {
  item: {
    books: { en: 'Books & textbooks', bn: 'বই ও পাঠ্যবই' },
    study: { en: 'Notes & study material', bn: 'নোটস ও পড়ার সামগ্রী' },
    stationery: { en: 'Stationery', bn: 'স্টেশনারি' },
    clothes: { en: 'Clothes', bn: 'জামাকাপড়' },
    household: { en: 'Household items', bn: 'গৃহস্থালির জিনিস' },
    electronics: { en: 'Electronics', bn: 'ইলেকট্রনিক্স' },
    furniture: { en: 'Furniture', bn: 'আসবাবপত্র' },
    toys: { en: 'Toys & sports', bn: 'খেলনা ও খেলার সামগ্রী' },
    other: { en: 'Other', bn: 'অন্যান্য' },
  },
  skill: {
    tutoring: { en: 'Tutoring', bn: 'টিউশন' },
    tailoring: { en: 'Tailoring & alteration', bn: 'সেলাই ও অল্টারেশন' },
    repair: { en: 'Repair (electrical / mobile / cycle)', bn: 'মেরামত (ইলেকট্রিক / মোবাইল / সাইকেল)' },
    computer: { en: 'Computer & digital help', bn: 'কম্পিউটার ও ডিজিটাল সহায়তা' },
    handicraft: { en: 'Handicraft', bn: 'হস্তশিল্প' },
    cooking: { en: 'Cooking & catering', bn: 'রান্না ও ক্যাটারিং' },
    beauty: { en: 'Beauty & grooming', bn: 'বিউটি ও গ্রুমিং' },
    art: { en: 'Art, music & dance', bn: 'আঁকা, গান ও নাচ' },
    other: { en: 'Other', bn: 'অন্যান্য' },
  },
  product: {
    bags: { en: 'Bags', bn: 'ব্যাগ' },
    notebooks: { en: 'Notebooks & paper goods', bn: 'খাতা ও কাগজের জিনিস' },
    decor: { en: 'Home decor', bn: 'ঘর সাজানোর জিনিস' },
    clothing: { en: 'Clothing & textiles', bn: 'পোশাক ও বস্ত্র' },
    food: { en: 'Homemade food', bn: 'ঘরে তৈরি খাবার' },
    other: { en: 'Other', bn: 'অন্যান্য' },
  },
}

export const KIND_LABEL: Record<Kind, Label> = {
  item: { en: 'Item', bn: 'জিনিস' },
  skill: { en: 'Skill', bn: 'দক্ষতা' },
  product: { en: 'Product', bn: 'পণ্য' },
}

export const MODE_LABEL: Record<Mode, Label> = {
  give: { en: 'Free', bn: 'বিনামূল্যে' },
  lend: { en: 'Lend', bn: 'ধার' },
  sell: { en: 'For sale', bn: 'বিক্রি' },
  service: { en: 'Service', bn: 'পরিষেবা' },
}

export const MEMBER_TYPE_LABEL: Record<MemberType, Label> = {
  student: { en: 'Student', bn: 'ছাত্রছাত্রী' },
  resident: { en: 'Local resident', bn: 'স্থানীয় বাসিন্দা' },
  staff: { en: 'College staff', bn: 'কলেজ কর্মী' },
  artisan: { en: 'Artisan / skilled worker', bn: 'কারিগর / দক্ষ কর্মী' },
  shg: { en: "Self-help group", bn: 'স্বনির্ভর গোষ্ঠী' },
}

export const MATERIAL_LABEL: Record<MaterialType, Label> = {
  paper: { en: 'Paper', bn: 'কাগজ' },
  cloth: { en: 'Cloth', bn: 'কাপড়' },
  plastic: { en: 'Plastic', bn: 'প্লাস্টিক' },
  ewaste: { en: 'E-waste', bn: 'ই-বর্জ্য' },
  other: { en: 'Other', bn: 'অন্যান্য' },
}

export const CONDITION_LABEL: Record<string, Label> = {
  new: { en: 'New', bn: 'নতুন' },
  good: { en: 'Good', bn: 'ভালো' },
  fair: { en: 'Usable', bn: 'চলনসই' },
  needs_repair: { en: 'Needs repair', bn: 'মেরামত দরকার' },
}

export const STATUS_LABEL: Record<string, Label> = {
  available: { en: 'Available', bn: 'পাওয়া যাচ্ছে' },
  reserved: { en: 'Reserved', bn: 'সংরক্ষিত' },
  completed: { en: 'Completed', bn: 'সম্পন্ন' },
  withdrawn: { en: 'Withdrawn', bn: 'প্রত্যাহৃত' },
  requested: { en: 'Requested', bn: 'অনুরোধ করা হয়েছে' },
  accepted: { en: 'Accepted', bn: 'গৃহীত' },
  declined: { en: 'Declined', bn: 'প্রত্যাখ্যাত' },
  cancelled: { en: 'Cancelled', bn: 'বাতিল' },
  open: { en: 'Open', bn: 'খোলা' },
  matched: { en: 'Matched', bn: 'মিলেছে' },
  fulfilled: { en: 'Fulfilled', bn: 'পূরণ হয়েছে' },
  closed: { en: 'Closed', bn: 'বন্ধ' },
  collected: { en: 'Collected', bn: 'সংগৃহীত' },
  with_maker: { en: 'With maker', bn: 'কারিগরের কাছে' },
  converted: { en: 'Made into product', bn: 'পণ্যে রূপান্তরিত' },
}

/** Platform fee cap for the ethical marketplace (mirrors the database rule). */
export const MAX_PLATFORM_FEE_SHARE = 0.1
