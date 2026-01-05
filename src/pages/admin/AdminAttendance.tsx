import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Plus, Calendar, Users, Clock, FileText } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isWeekend } from 'date-fns';

interface Employee {
  id: string;
  full_name: string;
  email: string;
  position: string | null;
  department: string | null;
  annual_leave_balance: number;
  sick_leave_balance: number;
  is_active: boolean;
}

interface AttendanceRecord {
  id: string;
  employee_id: string;
  date: string;
  clock_in: string | null;
  clock_out: string | null;
  status: string;
  notes: string | null;
}

export const AdminAttendance = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [isAddEmployeeOpen, setIsAddEmployeeOpen] = useState(false);
  const [newEmployee, setNewEmployee] = useState({ full_name: '', email: '', position: '', department: '' });
  const { toast } = useToast();

  useEffect(() => {
    fetchData();
  }, [selectedMonth]);

  const fetchData = async () => {
    setIsLoading(true);
    const monthStart = startOfMonth(new Date(selectedMonth));
    const monthEnd = endOfMonth(new Date(selectedMonth));

    const [employeesRes, attendanceRes] = await Promise.all([
      supabase.from('employees').select('*').eq('is_active', true).order('full_name'),
      supabase.from('attendance').select('*')
        .gte('date', format(monthStart, 'yyyy-MM-dd'))
        .lte('date', format(monthEnd, 'yyyy-MM-dd')),
    ]);

    if (employeesRes.data) setEmployees(employeesRes.data);
    if (attendanceRes.data) setAttendance(attendanceRes.data);
    setIsLoading(false);
  };

  const addEmployee = async () => {
    const { error } = await supabase.from('employees').insert({
      full_name: newEmployee.full_name,
      email: newEmployee.email,
      position: newEmployee.position || null,
      department: newEmployee.department || null,
    });

    if (error) {
      toast({ title: 'Error', description: 'Failed to add employee', variant: 'destructive' });
    } else {
      toast({ title: 'Success', description: 'Employee added successfully' });
      setNewEmployee({ full_name: '', email: '', position: '', department: '' });
      setIsAddEmployeeOpen(false);
      fetchData();
    }
  };

  const markAttendance = async (employeeId: string, date: string, status: string) => {
    const existing = attendance.find((a) => a.employee_id === employeeId && a.date === date);
    
    if (existing) {
      await supabase.from('attendance').update({ status }).eq('id', existing.id);
    } else {
      await supabase.from('attendance').insert({
        employee_id: employeeId,
        date,
        status,
        clock_in: status === 'present' ? new Date().toISOString() : null,
      });
    }
    fetchData();
  };

  const getAttendanceStatus = (employeeId: string, date: string) => {
    return attendance.find((a) => a.employee_id === employeeId && a.date === date)?.status || '';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'present': return 'bg-green-100 text-green-800';
      case 'absent': return 'bg-red-100 text-red-800';
      case 'leave': return 'bg-yellow-100 text-yellow-800';
      case 'half-day': return 'bg-blue-100 text-blue-800';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const generateMonthlyReport = () => {
    const monthDays = eachDayOfInterval({
      start: startOfMonth(new Date(selectedMonth)),
      end: endOfMonth(new Date(selectedMonth)),
    }).filter((day) => !isWeekend(day));

    const report = employees.map((emp) => {
      const empAttendance = attendance.filter((a) => a.employee_id === emp.id);
      return {
        name: emp.full_name,
        present: empAttendance.filter((a) => a.status === 'present').length,
        absent: empAttendance.filter((a) => a.status === 'absent').length,
        leave: empAttendance.filter((a) => a.status === 'leave').length,
        halfDay: empAttendance.filter((a) => a.status === 'half-day').length,
        workingDays: monthDays.length,
      };
    });

    return report;
  };

  const report = generateMonthlyReport();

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
          <h1 className="text-3xl font-bold text-foreground">Attendance Tracking</h1>
          <p className="text-muted-foreground">Manage employee attendance and view reports</p>
        </div>
        <Dialog open={isAddEmployeeOpen} onOpenChange={setIsAddEmployeeOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" /> Add Employee
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Employee</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Full Name</Label>
                <Input
                  value={newEmployee.full_name}
                  onChange={(e) => setNewEmployee({ ...newEmployee, full_name: e.target.value })}
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={newEmployee.email}
                  onChange={(e) => setNewEmployee({ ...newEmployee, email: e.target.value })}
                />
              </div>
              <div>
                <Label>Position</Label>
                <Input
                  value={newEmployee.position}
                  onChange={(e) => setNewEmployee({ ...newEmployee, position: e.target.value })}
                />
              </div>
              <div>
                <Label>Department</Label>
                <Input
                  value={newEmployee.department}
                  onChange={(e) => setNewEmployee({ ...newEmployee, department: e.target.value })}
                />
              </div>
              <Button onClick={addEmployee} className="w-full">Add Employee</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Employees</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{employees.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Present Today</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {attendance.filter((a) => a.date === format(new Date(), 'yyyy-MM-dd') && a.status === 'present').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">On Leave</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {attendance.filter((a) => a.date === format(new Date(), 'yyyy-MM-dd') && a.status === 'leave').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Absent</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {attendance.filter((a) => a.date === format(new Date(), 'yyyy-MM-dd') && a.status === 'absent').length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Month Selector */}
      <div className="flex items-center gap-4">
        <Label>Select Month:</Label>
        <Input
          type="month"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="w-48"
        />
      </div>

      {/* Monthly Report */}
      <Card>
        <CardHeader>
          <CardTitle>Monthly Attendance Report</CardTitle>
          <CardDescription>Summary for {format(new Date(selectedMonth), 'MMMM yyyy')}</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead className="text-center">Present</TableHead>
                <TableHead className="text-center">Absent</TableHead>
                <TableHead className="text-center">Leave</TableHead>
                <TableHead className="text-center">Half Day</TableHead>
                <TableHead className="text-center">Working Days</TableHead>
                <TableHead className="text-center">Attendance %</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.map((r) => (
                <TableRow key={r.name}>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell className="text-center">
                    <Badge className="bg-green-100 text-green-800">{r.present}</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge className="bg-red-100 text-red-800">{r.absent}</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge className="bg-yellow-100 text-yellow-800">{r.leave}</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge className="bg-blue-100 text-blue-800">{r.halfDay}</Badge>
                  </TableCell>
                  <TableCell className="text-center">{r.workingDays}</TableCell>
                  <TableCell className="text-center">
                    {r.workingDays > 0 ? Math.round(((r.present + r.halfDay * 0.5) / r.workingDays) * 100) : 0}%
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Quick Attendance Marking */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Attendance - Today ({format(new Date(), 'dd MMM yyyy')})</CardTitle>
          <CardDescription>Mark attendance for employees</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Position</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employees.map((emp) => {
                const todayStatus = getAttendanceStatus(emp.id, format(new Date(), 'yyyy-MM-dd'));
                return (
                  <TableRow key={emp.id}>
                    <TableCell className="font-medium">{emp.full_name}</TableCell>
                    <TableCell>{emp.position || '-'}</TableCell>
                    <TableCell>{emp.department || '-'}</TableCell>
                    <TableCell>
                      {todayStatus ? (
                        <Badge className={getStatusColor(todayStatus)}>{todayStatus}</Badge>
                      ) : (
                        <Badge variant="outline">Not marked</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={todayStatus}
                        onValueChange={(value) => markAttendance(emp.id, format(new Date(), 'yyyy-MM-dd'), value)}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue placeholder="Mark" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="present">Present</SelectItem>
                          <SelectItem value="absent">Absent</SelectItem>
                          <SelectItem value="leave">Leave</SelectItem>
                          <SelectItem value="half-day">Half Day</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
