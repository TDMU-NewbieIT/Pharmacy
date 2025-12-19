import Carousel from '@/components/layout/Carousel';
import ProductSection from '@/components/prodcuts/ProductSection';
import Chatbot from '@/components/chatbot/chatbot';
export default function HomePage() {
  return (
    <main className="flex flex-col">
      <Carousel />
      <ProductSection />
      <Chatbot />
    </main>
  );
}
