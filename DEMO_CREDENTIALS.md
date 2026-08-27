# Demo Data — Login Credentials

All seeded accounts share the same password: **`Demo@1234!`**
(Admin account has its own password, set separately.)

## Admin
| Name | Email | Password |
|---|---|---|
| Admin User | admin@manit.ac.in | Admin@2026! |

## Hostel Office
| Name | Email | Password |
|---|---|---|
| Hostel Office | hostel.office@manit.ac.in | Demo@1234! |

## Supervisors (one per department)
| Name | Email | Department |
|---|---|---|
| Ramesh Kulkarni | supervisor.maintenance@manit.ac.in | Maintenance |
| Sunita Rao | supervisor.mess@manit.ac.in | Mess |
| Meera Nair | supervisor.water@manit.ac.in | Water |
| Vikram Singh | supervisor.electricity@manit.ac.in | Electricity |
| Ajay Chauhan | supervisor.security@manit.ac.in | Security |
| Kavita Joshi | supervisor.cleaning@manit.ac.in | Cleaning |
| Arjun Mehta | supervisor.internet@manit.ac.in | Internet |
| Deepak Verma | supervisor.other@manit.ac.in | Other |

(Password for all: `Demo@1234!`)

## Team Members (two per department)
| Name | Email | Department |
|---|---|---|
| Suresh Patil | team.maintenance1@manit.ac.in | Maintenance |
| Mahesh Yadav | team.maintenance2@manit.ac.in | Maintenance |
| Geeta Devi | team.mess1@manit.ac.in | Mess |
| Ramu Prasad | team.mess2@manit.ac.in | Mess |
| Anil Kumar | team.water1@manit.ac.in | Water |
| Sanjay Gupta | team.water2@manit.ac.in | Water |
| Vinod Sharma | team.electricity1@manit.ac.in | Electricity |
| Ravi Teja | team.electricity2@manit.ac.in | Electricity |
| Bhupendra Rathore | team.security1@manit.ac.in | Security |
| Naveen Reddy | team.security2@manit.ac.in | Security |
| Lakshmi Bai | team.cleaning1@manit.ac.in | Cleaning |
| Manoj Tiwari | team.cleaning2@manit.ac.in | Cleaning |
| Karan Malhotra | team.internet1@manit.ac.in | Internet |
| Rohit Bansal | team.internet2@manit.ac.in | Internet |
| Dinesh Choudhary | team.other1@manit.ac.in | Other |
| Pankaj Rawat | team.other2@manit.ac.in | Other |

(Password for all: `Demo@1234!`)

## Students
| Name | Email |
|---|---|
| Rahul Sharma | student1@manit.ac.in |
| Priya Patel | student2@manit.ac.in |
| Amit Kumar | student3@manit.ac.in |
| Sneha Reddy | student4@manit.ac.in |
| Vikas Gupta | student5@manit.ac.in |
| Anjali Singh | student6@manit.ac.in |
| Rohan Mehta | student7@manit.ac.in |
| Divya Nair | student8@manit.ac.in |
| Karthik Iyer | student9@manit.ac.in |
| Neha Joshi | student10@manit.ac.in |

(Password for all: `Demo@1234!`)

*Note: an additional `student1@manit.ac.in` / `StrongPass1!` account was created earlier during testing — this file's `student1` row above is the same account, just re-listed here with the demo password reference. If login fails with `Demo@1234!` for student1 specifically, use `StrongPass1!` instead.*

## Complaint Data
- **50 complaints** seeded across all 8 departments (Maintenance, Mess, Water, Electricity, Security, Cleaning, Internet, Other)
- Spread across **Hostel 1–12**, **Blocks A–D**
- Statuses distributed across OPEN, ASSIGNED, IN_PROGRESS, RESOLVED, CLOSED, ESCALATED, CANNOT_RESOLVE
- Priorities mixed across LOW, MEDIUM, HIGH, CRITICAL
- Each complaint includes realistic audit history (CREATED → ASSIGNED → RESOLVED/CLOSED as applicable)
