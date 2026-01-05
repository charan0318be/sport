import { useEffect, useState } from 'react';
import { Layout } from '@/components/Layout';
import { supabase } from '@/integrations/supabase/client';
import { Loader2 } from 'lucide-react';

interface AboutContent {
  hero_title: string;
  hero_subtitle: string;
  sections: Array<{ title: string; content: string }>;
}

export default function About() {
  const [content, setContent] = useState<AboutContent | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchContent = async () => {
      const { data, error } = await supabase
        .from('cms_content')
        .select('content')
        .eq('page_key', 'about')
        .maybeSingle();

      if (!error && data) {
        setContent(data.content as unknown as AboutContent);
      }
      setIsLoading(false);
    };
    fetchContent();
  }, []);

  if (isLoading) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            {content?.hero_title || 'About Us'}
          </h1>
          <p className="text-xl opacity-90 max-w-2xl mx-auto">
            {content?.hero_subtitle || 'Learn more about our story'}
          </p>
        </div>
      </section>

      {/* Content Sections */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto space-y-12">
            {content?.sections?.map((section, index) => (
              <div key={index} className="bg-card rounded-lg p-8 shadow-sm border">
                <h2 className="text-2xl font-bold text-foreground mb-4">
                  {section.title}
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  {section.content}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
}
