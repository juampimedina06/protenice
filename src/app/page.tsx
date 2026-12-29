import { ProteniceClientApp } from '@/components/ProteniceClientApp';
import { SupplementsPromo } from '@/components/SupplementsPromo';
import { getCatalog } from '@/server/catalog';

// Price, availability and opening changes show up shortly after they are saved.
export const revalidate = 30;

export default async function HomePage() {
  return <ProteniceClientApp catalog={await getCatalog()} supplements={<SupplementsPromo />} />;
}
