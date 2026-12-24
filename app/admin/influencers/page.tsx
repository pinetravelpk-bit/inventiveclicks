import {redirect} from 'next/navigation';
// Old address: influencer applications now live in the unified lead inbox.
export default function Influencers(){redirect('/admin/leads?source=influencer')}
