import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Plus, Trash2, Save, ExternalLink, GripVertical, ArrowUp, ArrowDown } from 'lucide-react';

interface Section {
  title: string;
  content: string;
}

interface HeroStat {
  icon: string;
  value: string;
  label: string;
}

interface CTAFeature {
  icon: string;
  title: string;
  description: string;
}

interface HomeContent {
  hero: {
    badge: string;
    title_line1: string;
    title_line2: string;
    subtitle: string;
    stats: HeroStat[];
  };
  cta: {
    title: string;
    features: CTAFeature[];
    card_title: string;
    card_subtitle: string;
  };
}

interface AboutContent {
  hero_title: string;
  hero_subtitle: string;
  sections: Section[];
}

interface ContactContent {
  hero_title: string;
  hero_subtitle: string;
  address: string;
  phone: string;
  email: string;
  hours: string;
}

const defaultHomeContent: HomeContent = {
  hero: {
    badge: 'Premium Sports Facility',
    title_line1: 'Elevate Your',
    title_line2: 'Game Today',
    subtitle: 'World-class sports facilities with state-of-the-art equipment, expert coaching, and flexible memberships tailored to your goals.',
    stats: [
      { icon: 'users', value: '5000+', label: 'Active Members' },
      { icon: 'trophy', value: '8+', label: 'Sports Available' },
      { icon: 'clock', value: '24/7', label: 'Open Hours' },
    ],
  },
  cta: {
    title: 'Why Choose Us',
    features: [
      { icon: 'shield', title: 'Premium Facilities', description: 'State-of-the-art equipment and well-maintained courts' },
      { icon: 'users', title: 'Expert Coaching', description: 'Learn from certified professional coaches' },
      { icon: 'calendar', title: 'Flexible Booking', description: 'Easy online booking with instant confirmation' },
      { icon: 'trophy', title: 'Competitive Events', description: 'Regular tournaments and competitive matches' },
    ],
    card_title: 'Ready to Start Your Journey?',
    card_subtitle: 'Join thousands of members who have transformed their fitness journey with us.',
  },
};

export const AdminCMS = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('home');
  const [homeContent, setHomeContent] = useState<HomeContent>(defaultHomeContent);
  const [aboutContent, setAboutContent] = useState<AboutContent>({
    hero_title: '',
    hero_subtitle: '',
    sections: [],
  });
  const [contactContent, setContactContent] = useState<ContactContent>({
    hero_title: '',
    hero_subtitle: '',
    address: '',
    phone: '',
    email: '',
    hours: '',
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchContent();
  }, []);

  const fetchContent = async () => {
    const { data, error } = await supabase.from('cms_content').select('*');
    
    if (!error && data) {
      data.forEach((item) => {
        if (item.page_key === 'home') {
          setHomeContent(item.content as unknown as HomeContent);
        } else if (item.page_key === 'about') {
          setAboutContent(item.content as unknown as AboutContent);
        } else if (item.page_key === 'contact') {
          setContactContent(item.content as unknown as ContactContent);
        }
      });
    }
    setIsLoading(false);
  };

  const saveHomeContent = async () => {
    setIsSaving(true);
    
    // Check if home content exists
    const { data: existing } = await supabase
      .from('cms_content')
      .select('id')
      .eq('page_key', 'home')
      .maybeSingle();

    let error;
    if (existing) {
      const result = await supabase
        .from('cms_content')
        .update({ content: JSON.parse(JSON.stringify(homeContent)) })
        .eq('page_key', 'home');
      error = result.error;
    } else {
      const result = await supabase
        .from('cms_content')
        .insert({ page_key: 'home', title: 'Home Page', content: JSON.parse(JSON.stringify(homeContent)) });
      error = result.error;
    }

    if (error) {
      toast({ title: 'Error', description: 'Failed to save Home page', variant: 'destructive' });
    } else {
      toast({ title: 'Saved', description: 'Home page updated successfully' });
    }
    setIsSaving(false);
  };

  const saveAboutContent = async () => {
    setIsSaving(true);
    const { error } = await supabase
      .from('cms_content')
      .update({ content: JSON.parse(JSON.stringify(aboutContent)) })
      .eq('page_key', 'about');

    if (error) {
      toast({ title: 'Error', description: 'Failed to save About page', variant: 'destructive' });
    } else {
      toast({ title: 'Saved', description: 'About page updated successfully' });
    }
    setIsSaving(false);
  };

  const saveContactContent = async () => {
    setIsSaving(true);
    const { error } = await supabase
      .from('cms_content')
      .update({ content: JSON.parse(JSON.stringify(contactContent)) })
      .eq('page_key', 'contact');

    if (error) {
      toast({ title: 'Error', description: 'Failed to save Contact page', variant: 'destructive' });
    } else {
      toast({ title: 'Saved', description: 'Contact page updated successfully' });
    }
    setIsSaving(false);
  };

  // About sections management
  const addSection = () => {
    setAboutContent({
      ...aboutContent,
      sections: [...aboutContent.sections, { title: '', content: '' }],
    });
  };

  const removeSection = (index: number) => {
    setAboutContent({
      ...aboutContent,
      sections: aboutContent.sections.filter((_, i) => i !== index),
    });
  };

  const updateSection = (index: number, field: 'title' | 'content', value: string) => {
    const newSections = [...aboutContent.sections];
    newSections[index][field] = value;
    setAboutContent({ ...aboutContent, sections: newSections });
  };

  const moveSection = (index: number, direction: 'up' | 'down') => {
    const newSections = [...aboutContent.sections];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newSections.length) return;
    [newSections[index], newSections[targetIndex]] = [newSections[targetIndex], newSections[index]];
    setAboutContent({ ...aboutContent, sections: newSections });
  };

  // Home stats management
  const addStat = () => {
    setHomeContent({
      ...homeContent,
      hero: {
        ...homeContent.hero,
        stats: [...homeContent.hero.stats, { icon: 'star', value: '0', label: 'New Stat' }],
      },
    });
  };

  const removeStat = (index: number) => {
    setHomeContent({
      ...homeContent,
      hero: {
        ...homeContent.hero,
        stats: homeContent.hero.stats.filter((_, i) => i !== index),
      },
    });
  };

  const updateStat = (index: number, field: keyof HeroStat, value: string) => {
    const newStats = [...homeContent.hero.stats];
    newStats[index][field] = value;
    setHomeContent({ ...homeContent, hero: { ...homeContent.hero, stats: newStats } });
  };

  const moveStat = (index: number, direction: 'up' | 'down') => {
    const newStats = [...homeContent.hero.stats];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newStats.length) return;
    [newStats[index], newStats[targetIndex]] = [newStats[targetIndex], newStats[index]];
    setHomeContent({ ...homeContent, hero: { ...homeContent.hero, stats: newStats } });
  };

  // CTA features management
  const addFeature = () => {
    setHomeContent({
      ...homeContent,
      cta: {
        ...homeContent.cta,
        features: [...homeContent.cta.features, { icon: 'star', title: 'New Feature', description: 'Description here' }],
      },
    });
  };

  const removeFeature = (index: number) => {
    setHomeContent({
      ...homeContent,
      cta: {
        ...homeContent.cta,
        features: homeContent.cta.features.filter((_, i) => i !== index),
      },
    });
  };

  const updateFeature = (index: number, field: keyof CTAFeature, value: string) => {
    const newFeatures = [...homeContent.cta.features];
    newFeatures[index][field] = value;
    setHomeContent({ ...homeContent, cta: { ...homeContent.cta, features: newFeatures } });
  };

  const moveFeature = (index: number, direction: 'up' | 'down') => {
    const newFeatures = [...homeContent.cta.features];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newFeatures.length) return;
    [newFeatures[index], newFeatures[targetIndex]] = [newFeatures[targetIndex], newFeatures[index]];
    setHomeContent({ ...homeContent, cta: { ...homeContent.cta, features: newFeatures } });
  };

  const getVisitUrl = () => {
    switch (activeTab) {
      case 'home':
        return '/';
      case 'about':
        return '/about';
      case 'contact':
        return '/contact';
      default:
        return '/';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Content Management</h1>
          <p className="text-muted-foreground">Edit your website pages content</p>
        </div>
        <Button variant="outline" onClick={() => window.open(getVisitUrl(), '_blank')}>
          <ExternalLink className="h-4 w-4 mr-2" />
          Visit Site
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="home">Home Page</TabsTrigger>
          <TabsTrigger value="about">About Page</TabsTrigger>
          <TabsTrigger value="contact">Contact Page</TabsTrigger>
        </TabsList>

        {/* HOME PAGE */}
        <TabsContent value="home" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Hero Section</CardTitle>
              <CardDescription>The main banner area of the Home page</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Badge Text</Label>
                <Input
                  value={homeContent.hero.badge}
                  onChange={(e) => setHomeContent({ ...homeContent, hero: { ...homeContent.hero, badge: e.target.value } })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Title Line 1</Label>
                  <Input
                    value={homeContent.hero.title_line1}
                    onChange={(e) => setHomeContent({ ...homeContent, hero: { ...homeContent.hero, title_line1: e.target.value } })}
                  />
                </div>
                <div>
                  <Label>Title Line 2 (Highlighted)</Label>
                  <Input
                    value={homeContent.hero.title_line2}
                    onChange={(e) => setHomeContent({ ...homeContent, hero: { ...homeContent.hero, title_line2: e.target.value } })}
                  />
                </div>
              </div>
              <div>
                <Label>Subtitle</Label>
                <Textarea
                  rows={3}
                  value={homeContent.hero.subtitle}
                  onChange={(e) => setHomeContent({ ...homeContent, hero: { ...homeContent.hero, subtitle: e.target.value } })}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Hero Stats</CardTitle>
                <CardDescription>Statistics displayed in the hero section (drag to reorder)</CardDescription>
              </div>
              <Button onClick={addStat} size="sm">
                <Plus className="h-4 w-4 mr-2" /> Add Stat
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {homeContent.hero.stats.map((stat, index) => (
                <div key={index} className="flex items-center gap-2 border rounded-lg p-3 bg-muted/30">
                  <div className="flex flex-col gap-1">
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => moveStat(index, 'up')} disabled={index === 0}>
                      <ArrowUp className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => moveStat(index, 'down')} disabled={index === homeContent.hero.stats.length - 1}>
                      <ArrowDown className="h-3 w-3" />
                    </Button>
                  </div>
                  <GripVertical className="h-5 w-5 text-muted-foreground" />
                  <div className="flex-1 grid grid-cols-3 gap-2">
                    <Input
                      placeholder="Icon (users/trophy/clock)"
                      value={stat.icon}
                      onChange={(e) => updateStat(index, 'icon', e.target.value)}
                    />
                    <Input
                      placeholder="Value"
                      value={stat.value}
                      onChange={(e) => updateStat(index, 'value', e.target.value)}
                    />
                    <Input
                      placeholder="Label"
                      value={stat.label}
                      onChange={(e) => updateStat(index, 'label', e.target.value)}
                    />
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => removeStat(index)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>CTA Section</CardTitle>
              <CardDescription>The call-to-action section content</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Section Title</Label>
                <Input
                  value={homeContent.cta.title}
                  onChange={(e) => setHomeContent({ ...homeContent, cta: { ...homeContent.cta, title: e.target.value } })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Card Title</Label>
                  <Input
                    value={homeContent.cta.card_title}
                    onChange={(e) => setHomeContent({ ...homeContent, cta: { ...homeContent.cta, card_title: e.target.value } })}
                  />
                </div>
                <div>
                  <Label>Card Subtitle</Label>
                  <Input
                    value={homeContent.cta.card_subtitle}
                    onChange={(e) => setHomeContent({ ...homeContent, cta: { ...homeContent.cta, card_subtitle: e.target.value } })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>CTA Features</CardTitle>
                <CardDescription>Features displayed in the "Why Choose Us" section</CardDescription>
              </div>
              <Button onClick={addFeature} size="sm">
                <Plus className="h-4 w-4 mr-2" /> Add Feature
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {homeContent.cta.features.map((feature, index) => (
                <div key={index} className="flex items-start gap-2 border rounded-lg p-3 bg-muted/30">
                  <div className="flex flex-col gap-1 mt-2">
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => moveFeature(index, 'up')} disabled={index === 0}>
                      <ArrowUp className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => moveFeature(index, 'down')} disabled={index === homeContent.cta.features.length - 1}>
                      <ArrowDown className="h-3 w-3" />
                    </Button>
                  </div>
                  <GripVertical className="h-5 w-5 text-muted-foreground mt-3" />
                  <div className="flex-1 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        placeholder="Icon (shield/users/calendar/trophy)"
                        value={feature.icon}
                        onChange={(e) => updateFeature(index, 'icon', e.target.value)}
                      />
                      <Input
                        placeholder="Title"
                        value={feature.title}
                        onChange={(e) => updateFeature(index, 'title', e.target.value)}
                      />
                    </div>
                    <Input
                      placeholder="Description"
                      value={feature.description}
                      onChange={(e) => updateFeature(index, 'description', e.target.value)}
                    />
                  </div>
                  <Button variant="ghost" size="icon" className="mt-2" onClick={() => removeFeature(index)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Button onClick={saveHomeContent} disabled={isSaving}>
            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Home Page
          </Button>
        </TabsContent>

        {/* ABOUT PAGE */}
        <TabsContent value="about" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Hero Section</CardTitle>
              <CardDescription>The main banner area of the About page</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Hero Title</Label>
                <Input
                  value={aboutContent.hero_title}
                  onChange={(e) => setAboutContent({ ...aboutContent, hero_title: e.target.value })}
                />
              </div>
              <div>
                <Label>Hero Subtitle</Label>
                <Input
                  value={aboutContent.hero_subtitle}
                  onChange={(e) => setAboutContent({ ...aboutContent, hero_subtitle: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Content Sections</CardTitle>
                <CardDescription>Add or edit content sections (use arrows to reorder)</CardDescription>
              </div>
              <Button onClick={addSection} size="sm">
                <Plus className="h-4 w-4 mr-2" /> Add Section
              </Button>
            </CardHeader>
            <CardContent className="space-y-6">
              {aboutContent.sections.map((section, index) => (
                <div key={index} className="border rounded-lg p-4 space-y-4 bg-muted/30">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex flex-col gap-1">
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => moveSection(index, 'up')} disabled={index === 0}>
                          <ArrowUp className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => moveSection(index, 'down')} disabled={index === aboutContent.sections.length - 1}>
                          <ArrowDown className="h-3 w-3" />
                        </Button>
                      </div>
                      <GripVertical className="h-5 w-5 text-muted-foreground" />
                      <Label className="text-base font-medium">Section {index + 1}</Label>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => removeSection(index)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                  <div>
                    <Label>Title</Label>
                    <Input
                      value={section.title}
                      onChange={(e) => updateSection(index, 'title', e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Content</Label>
                    <Textarea
                      rows={4}
                      value={section.content}
                      onChange={(e) => updateSection(index, 'content', e.target.value)}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Button onClick={saveAboutContent} disabled={isSaving}>
            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save About Page
          </Button>
        </TabsContent>

        {/* CONTACT PAGE */}
        <TabsContent value="contact" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Hero Section</CardTitle>
              <CardDescription>The main banner area of the Contact page</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Hero Title</Label>
                <Input
                  value={contactContent.hero_title}
                  onChange={(e) => setContactContent({ ...contactContent, hero_title: e.target.value })}
                />
              </div>
              <div>
                <Label>Hero Subtitle</Label>
                <Input
                  value={contactContent.hero_subtitle}
                  onChange={(e) => setContactContent({ ...contactContent, hero_subtitle: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
              <CardDescription>Your facility's contact details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Address</Label>
                <Input
                  value={contactContent.address}
                  onChange={(e) => setContactContent({ ...contactContent, address: e.target.value })}
                />
              </div>
              <div>
                <Label>Phone</Label>
                <Input
                  value={contactContent.phone}
                  onChange={(e) => setContactContent({ ...contactContent, phone: e.target.value })}
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  value={contactContent.email}
                  onChange={(e) => setContactContent({ ...contactContent, email: e.target.value })}
                />
              </div>
              <div>
                <Label>Business Hours</Label>
                <Textarea
                  rows={3}
                  value={contactContent.hours}
                  onChange={(e) => setContactContent({ ...contactContent, hours: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          <Button onClick={saveContactContent} disabled={isSaving}>
            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Contact Page
          </Button>
        </TabsContent>
      </Tabs>
    </div>
  );
};
