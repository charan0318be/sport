import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { Search, Tag, MessageSquare, Plus, X, User } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface MemberTag {
  id: string;
  name: string;
  color: string;
}

interface MemberNote {
  id: string;
  note_type: string;
  content: string;
  created_at: string;
  admin_id: string;
}

interface Member {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  created_at: string;
  user_memberships: { 
    status: string; 
    end_date: string;
    membership_plans: { name: string } | null;
  }[];
  bookings: { id: string }[];
}

export const AdminCRM = () => {
  const [members, setMembers] = useState<Member[]>([]);
  const [tags, setTags] = useState<MemberTag[]>([]);
  const [memberTags, setMemberTags] = useState<Record<string, string[]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [memberNotes, setMemberNotes] = useState<MemberNote[]>([]);
  const [newNote, setNewNote] = useState('');
  const [noteType, setNoteType] = useState('general');
  const [filterTag, setFilterTag] = useState<string>('all');
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch members with their bookings count
      const { data: membersData } = await supabase
        .from('profiles')
        .select(`
          id,
          email,
          full_name,
          phone,
          created_at,
          user_memberships (status, end_date, membership_plans:plan_id (name)),
          bookings:bookings (id)
        `)
        .order('created_at', { ascending: false });

      // Fetch tags
      const { data: tagsData } = await supabase
        .from('member_tags')
        .select('*');

      // Fetch tag assignments
      const { data: assignmentsData } = await supabase
        .from('member_tag_assignments')
        .select('member_id, tag_id');

      // Process tag assignments
      const tagMap: Record<string, string[]> = {};
      (assignmentsData || []).forEach(assignment => {
        if (!tagMap[assignment.member_id]) {
          tagMap[assignment.member_id] = [];
        }
        tagMap[assignment.member_id].push(assignment.tag_id);
      });

      setMembers(membersData as unknown as Member[] || []);
      setTags(tagsData || []);
      setMemberTags(tagMap);
    } catch (error) {
      console.error('Error fetching CRM data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMemberNotes = async (memberId: string) => {
    const { data } = await supabase
      .from('member_notes')
      .select('*')
      .eq('member_id', memberId)
      .order('created_at', { ascending: false });
    
    setMemberNotes(data || []);
  };

  const openMemberDetails = async (member: Member) => {
    setSelectedMember(member);
    await fetchMemberNotes(member.id);
  };

  const addNote = async () => {
    if (!selectedMember || !newNote.trim() || !user) return;

    try {
      const { error } = await supabase
        .from('member_notes')
        .insert({
          member_id: selectedMember.id,
          admin_id: user.id,
          note_type: noteType,
          content: newNote.trim(),
        });

      if (error) throw error;

      await fetchMemberNotes(selectedMember.id);
      setNewNote('');
      toast({ title: 'Note added', description: 'Member note has been saved' });
    } catch (error) {
      console.error('Error adding note:', error);
      toast({ title: 'Error', description: 'Failed to add note', variant: 'destructive' });
    }
  };

  const toggleTag = async (memberId: string, tagId: string) => {
    const currentTags = memberTags[memberId] || [];
    const hasTag = currentTags.includes(tagId);

    try {
      if (hasTag) {
        await supabase
          .from('member_tag_assignments')
          .delete()
          .eq('member_id', memberId)
          .eq('tag_id', tagId);
      } else {
        await supabase
          .from('member_tag_assignments')
          .insert({ member_id: memberId, tag_id: tagId });
      }

      setMemberTags(prev => ({
        ...prev,
        [memberId]: hasTag 
          ? currentTags.filter(t => t !== tagId)
          : [...currentTags, tagId]
      }));
    } catch (error) {
      console.error('Error toggling tag:', error);
      toast({ title: 'Error', description: 'Failed to update tag', variant: 'destructive' });
    }
  };

  const getTagById = (tagId: string) => tags.find(t => t.id === tagId);

  const getActiveMembership = (member: Member) => {
    return member.user_memberships?.find(m => m.status === 'active');
  };

  const filteredMembers = members.filter(member => {
    const matchesSearch = 
      member.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.email?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesTag = filterTag === 'all' || (memberTags[member.id] || []).includes(filterTag);
    
    return matchesSearch && matchesTag;
  });

  const getNoteTypeColor = (type: string) => {
    switch (type) {
      case 'call': return 'bg-blue-500/20 text-blue-500';
      case 'email': return 'bg-green-500/20 text-green-500';
      case 'complaint': return 'bg-red-500/20 text-red-500';
      case 'feedback': return 'bg-yellow-500/20 text-yellow-500';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">CRM</h1>
        <p className="text-muted-foreground">Manage member relationships and communications</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search members..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        
        <Select value={filterTag} onValueChange={setFilterTag}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by tag" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Members</SelectItem>
            {tags.map(tag => (
              <SelectItem key={tag.id} value={tag.id}>
                <span className="flex items-center gap-2">
                  <span 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: tag.color }} 
                  />
                  {tag.name}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Member Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <p className="text-muted-foreground col-span-full text-center py-8">Loading...</p>
        ) : filteredMembers.length === 0 ? (
          <p className="text-muted-foreground col-span-full text-center py-8">No members found</p>
        ) : (
          filteredMembers.map(member => {
            const membership = getActiveMembership(member);
            const memberTagIds = memberTags[member.id] || [];
            
            return (
              <div 
                key={member.id} 
                className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 transition-colors cursor-pointer"
                onClick={() => openMemberDetails(member)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{member.full_name || 'No name'}</p>
                      <p className="text-sm text-muted-foreground">{member.email}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1 mb-3">
                  {memberTagIds.map(tagId => {
                    const tag = getTagById(tagId);
                    if (!tag) return null;
                    return (
                      <Badge
                        key={tagId}
                        variant="secondary"
                        style={{ backgroundColor: `${tag.color}20`, color: tag.color }}
                        className="text-xs"
                      >
                        {tag.name}
                      </Badge>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {member.bookings?.length || 0} bookings
                  </span>
                  {membership ? (
                    <Badge variant="outline" className="text-primary border-primary/30">
                      {membership.membership_plans?.name}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-muted-foreground">
                      No plan
                    </Badge>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Member Details Dialog */}
      <Dialog open={!!selectedMember} onOpenChange={() => setSelectedMember(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p>{selectedMember?.full_name || 'No name'}</p>
                <p className="text-sm font-normal text-muted-foreground">
                  {selectedMember?.email}
                </p>
              </div>
            </DialogTitle>
          </DialogHeader>

          {selectedMember && (
            <div className="space-y-6">
              {/* Member Info */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Phone</p>
                  <p className="font-medium">{selectedMember.phone || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Member Since</p>
                  <p className="font-medium">
                    {format(new Date(selectedMember.created_at), 'MMM dd, yyyy')}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Total Bookings</p>
                  <p className="font-medium">{selectedMember.bookings?.length || 0}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Membership</p>
                  <p className="font-medium">
                    {getActiveMembership(selectedMember)?.membership_plans?.name || 'None'}
                  </p>
                </div>
              </div>

              {/* Tags */}
              <div>
                <p className="text-sm font-medium mb-2">Tags</p>
                <div className="flex flex-wrap gap-2">
                  {tags.map(tag => {
                    const hasTag = (memberTags[selectedMember.id] || []).includes(tag.id);
                    return (
                      <Badge
                        key={tag.id}
                        variant={hasTag ? 'default' : 'outline'}
                        className="cursor-pointer"
                        style={hasTag ? { backgroundColor: tag.color } : {}}
                        onClick={() => toggleTag(selectedMember.id, tag.id)}
                      >
                        {tag.name}
                        {hasTag && <X className="h-3 w-3 ml-1" />}
                      </Badge>
                    );
                  })}
                </div>
              </div>

              {/* Add Note */}
              <div>
                <p className="text-sm font-medium mb-2">Add Note</p>
                <div className="flex gap-2 mb-2">
                  <Select value={noteType} onValueChange={setNoteType}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="general">General</SelectItem>
                      <SelectItem value="call">Call</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="feedback">Feedback</SelectItem>
                      <SelectItem value="complaint">Complaint</SelectItem>
                    </SelectContent>
                  </Select>
                  <Textarea
                    placeholder="Add a note about this member..."
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    className="flex-1"
                    rows={2}
                  />
                </div>
                <Button onClick={addNote} size="sm" disabled={!newNote.trim()}>
                  <Plus className="h-4 w-4 mr-1" /> Add Note
                </Button>
              </div>

              {/* Notes History */}
              <div>
                <p className="text-sm font-medium mb-2">Notes History</p>
                {memberNotes.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No notes yet</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {memberNotes.map(note => (
                      <div key={note.id} className="bg-muted/50 rounded-lg p-3">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-2 py-0.5 rounded text-xs ${getNoteTypeColor(note.note_type)}`}>
                            {note.note_type}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(note.created_at), 'MMM dd, yyyy HH:mm')}
                          </span>
                        </div>
                        <p className="text-sm">{note.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
