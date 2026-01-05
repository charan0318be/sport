import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Check, X, Calendar as CalendarIcon } from 'lucide-react';
import { format, differenceInDays, isWithinInterval, parseISO } from 'date-fns';
import { useAuth } from '@/hooks/useAuth';

interface Employee {
  id: string;
  full_name: string;
  email: string;
  annual_leave_balance: number;
  sick_leave_balance: number;
}

interface LeaveRequest {
  id: string;
  employee_id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  days_count: number;
  reason: string | null;
  status: string;
  created_at: string;
  employee?: Employee;
}

export const AdminLeaves = () => {
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    const [leavesRes, employeesRes] = await Promise.all([
      supabase.from('leave_requests').select('*').order('created_at', { ascending: false }),
      supabase.from('employees').select('*').eq('is_active', true),
    ]);

    if (employeesRes.data) setEmployees(employeesRes.data);
    if (leavesRes.data && employeesRes.data) {
      const leavesWithEmployee = leavesRes.data.map((leave) => ({
        ...leave,
        employee: employeesRes.data.find((e) => e.id === leave.employee_id),
      }));
      setLeaveRequests(leavesWithEmployee);
    }
    setIsLoading(false);
  };

  const handleLeaveAction = async (requestId: string, action: 'approved' | 'rejected', employeeId: string, leaveType: string, daysCount: number) => {
    const { error } = await supabase
      .from('leave_requests')
      .update({
        status: action,
        approved_by: user?.id,
        approved_at: new Date().toISOString(),
      })
      .eq('id', requestId);

    if (error) {
      toast({ title: 'Error', description: 'Failed to update leave request', variant: 'destructive' });
      return;
    }

    // Update leave balance if approved
    if (action === 'approved') {
      const employee = employees.find((e) => e.id === employeeId);
      if (employee) {
        const balanceField = leaveType === 'annual' ? 'annual_leave_balance' : 'sick_leave_balance';
        const newBalance = (employee[balanceField] || 0) - daysCount;
        await supabase.from('employees').update({ [balanceField]: Math.max(0, newBalance) }).eq('id', employeeId);
      }
    }

    toast({ title: 'Success', description: `Leave request ${action}` });
    fetchData();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getLeaveTypeColor = (type: string) => {
    switch (type) {
      case 'annual': return 'bg-blue-100 text-blue-800';
      case 'sick': return 'bg-orange-100 text-orange-800';
      case 'unpaid': return 'bg-gray-100 text-gray-800';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  // Get leaves for calendar highlighting
  const approvedLeaves = leaveRequests.filter((l) => l.status === 'approved');
  const leaveDates = approvedLeaves.flatMap((leave) => {
    const dates: Date[] = [];
    const start = parseISO(leave.start_date);
    const end = parseISO(leave.end_date);
    for (let i = 0; i <= differenceInDays(end, start); i++) {
      dates.push(new Date(start.getTime() + i * 24 * 60 * 60 * 1000));
    }
    return dates;
  });

  const getLeavesOnDate = (date: Date) => {
    return approvedLeaves.filter((leave) => {
      const start = parseISO(leave.start_date);
      const end = parseISO(leave.end_date);
      return isWithinInterval(date, { start, end });
    });
  };

  const leavesOnSelectedDate = getLeavesOnDate(selectedDate);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Leave Management</h1>
        <p className="text-muted-foreground">Manage employee leave requests and view calendar</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Leave Calendar */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5" />
              Leave Calendar
            </CardTitle>
            <CardDescription>View approved leaves</CardDescription>
          </CardHeader>
          <CardContent>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              modifiers={{ leave: leaveDates }}
              modifiersStyles={{ leave: { backgroundColor: 'hsl(var(--primary) / 0.2)', borderRadius: '4px' } }}
              className="rounded-md border"
            />
            {leavesOnSelectedDate.length > 0 && (
              <div className="mt-4 space-y-2">
                <p className="text-sm font-medium">On leave ({format(selectedDate, 'dd MMM')}):</p>
                {leavesOnSelectedDate.map((leave) => (
                  <div key={leave.id} className="text-sm text-muted-foreground">
                    • {leave.employee?.full_name} ({leave.leave_type})
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Leave Balances */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Employee Leave Balances</CardTitle>
            <CardDescription>Current leave balance for all employees</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead className="text-center">Annual Leave</TableHead>
                  <TableHead className="text-center">Sick Leave</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.map((emp) => (
                  <TableRow key={emp.id}>
                    <TableCell className="font-medium">{emp.full_name}</TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-blue-100 text-blue-800">{emp.annual_leave_balance} days</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-orange-100 text-orange-800">{emp.sick_leave_balance} days</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Leave Requests */}
      <Card>
        <CardHeader>
          <CardTitle>Leave Requests</CardTitle>
          <CardDescription>Review and manage leave requests</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Start Date</TableHead>
                <TableHead>End Date</TableHead>
                <TableHead className="text-center">Days</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leaveRequests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell className="font-medium">{request.employee?.full_name}</TableCell>
                  <TableCell>
                    <Badge className={getLeaveTypeColor(request.leave_type)}>{request.leave_type}</Badge>
                  </TableCell>
                  <TableCell>{format(parseISO(request.start_date), 'dd MMM yyyy')}</TableCell>
                  <TableCell>{format(parseISO(request.end_date), 'dd MMM yyyy')}</TableCell>
                  <TableCell className="text-center">{request.days_count}</TableCell>
                  <TableCell className="max-w-xs truncate">{request.reason || '-'}</TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(request.status)}>{request.status}</Badge>
                  </TableCell>
                  <TableCell>
                    {request.status === 'pending' && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-green-600"
                          onClick={() => handleLeaveAction(request.id, 'approved', request.employee_id, request.leave_type, request.days_count)}
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600"
                          onClick={() => handleLeaveAction(request.id, 'rejected', request.employee_id, request.leave_type, request.days_count)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {leaveRequests.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                    No leave requests found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
