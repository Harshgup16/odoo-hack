export type Profile = {
  id: string;
  employee_id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'employee';
  avatar_url: string | null;
  phone: string | null;
  address: string | null;
  department: string | null;
  designation: string | null;
  manager_id: string | null;
  date_of_joining: string | null;
  location: string | null;
  about: string | null;
  skills: string[] | null;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
};

export type Attendance = {
  id: string;
  employee_id: string;
  date: string;
  check_in: string | null;
  check_out: string | null;
  status: 'present' | 'absent' | 'half-day' | 'leave';
  work_hours: number;
  extra_hours: number;
  created_at: string;
};

export type LeaveRequest = {
  id: string;
  employee_id: string;
  leave_type: 'paid' | 'sick' | 'unpaid';
  start_date: string;
  end_date: string;
  remarks: string | null;
  status: 'pending' | 'approved' | 'rejected';
  admin_comment: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  profiles?: Profile;
};

export type LeaveBalance = {
  id: string;
  employee_id: string;
  leave_type: 'paid' | 'sick' | 'unpaid';
  total_days: number;
  used_days: number;
  year: number;
};

export type Salary = {
  id: string;
  employee_id: string;
  monthly_wage: number;
  basic_salary_pct: number;
  hra_pct: number;
  standard_allowance_pct: number;
  performance_bonus_pct: number;
  lta_pct: number;
  employee_pf: number;
  employer_pf: number;
  professional_tax: number;
  working_days_per_week: number;
  break_time_minutes: number;
  updated_at: string;
};

export type Holiday = {
  id: string;
  name: string;
  date: string;
  year: number;
};
