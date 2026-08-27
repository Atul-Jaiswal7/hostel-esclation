# MANIT Hostel Escalation Tracker - Deployment Guide

**Version:** 2.0 (PostgreSQL)  
**Last Updated:** 2026-08-27  
**Status:** Ready for Production Deployment

---

## 📋 Pre-Deployment Checklist

- [ ] Backup production database
- [ ] Review all changes in IMPLEMENTATION_REPORT.md
- [ ] Verify environment variables are set
- [ ] Run migration in staging environment first
- [ ] Complete testing checklist below
- [ ] Notify team of planned deployment

---

## 🗄️ DATABASE MIGRATION

### Step 1: Review Migration Script

The migration script is located at: `migrations/001_add_reassignment_requests.sql`

It creates:
- `reassignment_requests` table with proper relationships
- Indexes for performance optimization
- Partial unique index for dedupe_key (prevents duplicate active complaints)

### Step 2: Execute Migration

**Option A: Using psql (Recommended)**

```bash
psql -U your_user -d your_database -f migrations/001_add_reassignment_requests.sql
```

**Option B: Using PostgreSQL GUI (pgAdmin)**

1. Open pgAdmin and connect to your database
2. Click on "Tools" → "Query Tool"
3. Copy contents of `migrations/001_add_reassignment_requests.sql`
4. Paste into query editor
5. Click "Execute" (lightning bolt icon)

**Option C: Using Drizzle (If using Drizzle migrations)**

```bash
npx drizzle-kit migrate
```

### Step 3: Verify Migration

```sql
-- Check if table was created
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' AND table_name = 'reassignment_requests';

-- Check indexes
SELECT indexname FROM pg_indexes 
WHERE tablename = 'reassignment_requests';
```

Expected output should show:
- Table `reassignment_requests` exists
- 3 indexes: `idx_reassignment_requests_complaint`, `idx_reassignment_requests_status`, `idx_reassignment_requests_requested_by`
- Partial index: `idx_complaints_dedupe_key_open`

---

## ⚙️ ENVIRONMENT VARIABLES

Ensure these are set in your `.env.local` or production environment:

```bash
# Database
DATABASE_URL=postgresql://user:password@host:5432/dbname

# Gemini AI (for department prediction)
GEMINI_API_KEY=your_gemini_api_key

# Brevo Email Service
BREVO_API_KEY=your_brevo_api_key
BREVO_FROM_EMAIL=your_sender@email.com
BREVO_FROM_NAME=MANIT Hostel Escalation System

# Session & Security
NODE_ENV=production
SESSION_SECRET=your_secure_random_string_here
```

### Testing Variables

For development/testing, you can use:

```bash
# These will skip actual email sending in development
NODE_ENV=development
BREVO_API_KEY=test_key_for_dev
```

---

## 📦 APPLICATION DEPLOYMENT

### Step 1: Build the Application

```bash
npm install
npm run build
```

### Step 2: Stop Current Service (if running)

```bash
# If using PM2
pm2 stop escalation-tracker

# If using systemd
sudo systemctl stop escalation-tracker
```

### Step 3: Deploy New Code

```bash
# Copy files to production
cp -r .next /path/to/production/
cp -r node_modules /path/to/production/
cp package*.json /path/to/production/
```

### Step 4: Start Application

```bash
# If using PM2
pm2 start npm --name escalation-tracker -- start

# If using systemd
sudo systemctl start escalation-tracker

# Direct Node
node server.js
```

### Step 5: Verify Deployment

```bash
# Check application is running
curl http://localhost:3000/

# Check logs for errors
npm run logs  # or your logging mechanism
```

---

## 🧪 TESTING CHECKLIST

### Pre-Deployment Testing (Staging Environment)

**Unit Tests:**
- [ ] Status transition validation works correctly
- [ ] REOPENED status transitions properly
- [ ] Reassignment request creation succeeds
- [ ] Permission checks block unauthorized access
- [ ] Dedupe key generation is correct for all scopes

**Integration Tests:**
- [ ] Complete complaint lifecycle: CREATE → ASSIGNED → IN_PROGRESS → RESOLVED → REOPENED → CLOSED
- [ ] Supervisor dashboard shows correct metrics
- [ ] Team member workload counts accurately
- [ ] Fault type distribution displays correctly
- [ ] Reassignment request end-to-end workflow

**API Tests:**
- [ ] POST /api/escalations - Create complaint
- [ ] GET /api/escalations - List complaints (respects RBAC)
- [ ] PATCH /api/escalations/[id]/status - Update status
- [ ] POST /api/escalations/[id]/reassignment-request - Create request
- [ ] GET /api/escalations/reassignment-requests - List pending (supervisor only)
- [ ] PATCH /api/escalations/reassignment-requests/[id]/approve
- [ ] PATCH /api/escalations/reassignment-requests/[id]/reject
- [ ] GET /api/dashboard - All roles see correct dashboard

### Manual Testing (Staging Environment)

**Student Role:**
- [ ] Can create a complaint
- [ ] Can view only own complaints
- [ ] Cannot see other students' complaints
- [ ] Can view complaint status updates
- [ ] Can reopen a RESOLVED complaint
- [ ] Cannot reopen a CLOSED complaint
- [ ] Receives email when complaint is resolved
- [ ] Receives email when complaint is reopened

**Supervisor Role:**
- [ ] Can view only department complaints
- [ ] Can see team member workload
- [ ] Can see fault type distribution for last 30 days
- [ ] Can assign complaints to team members
- [ ] Can view pending reassignment requests
- [ ] Can approve reassignment request (department updates)
- [ ] Can reject reassignment request with notes
- [ ] Receives email when reassignment request is submitted
- [ ] Dashboard shows accurate metrics

**Team Member Role:**
- [ ] Can view only assigned complaints
- [ ] Can update complaint status
- [ ] Cannot assign complaints
- [ ] Can submit reassignment request with reason
- [ ] Cannot submit reassignment for same department
- [ ] Receives email when assigned to complaint
- [ ] Receives email when reassignment is approved/rejected

**Hostel Office Role:**
- [ ] Can see all complaints across departments
- [ ] Can create complaints on behalf of students
- [ ] Can create complaints without student account
- [ ] Can see all pending reassignment requests
- [ ] Can approve/reject any reassignment request
- [ ] Dashboard shows system-wide metrics

**Admin Role:**
- [ ] Has access to all features
- [ ] Can see all complaints and reassignment requests
- [ ] Dashboard shows complete system overview

### Email Testing

- [ ] Email notifications send on complaint creation
- [ ] Email notifications send on team member assignment
- [ ] Email notifications send on status change to RESOLVED
- [ ] Email notifications send on status change to REOPENED
- [ ] Email notifications send on reassignment request
- [ ] Brevo API errors don't crash the application
- [ ] Email failures don't block complaint operations

### Performance Testing

- [ ] Dashboard loads in < 2 seconds (all roles)
- [ ] List complaints with 1000+ records loads in < 3 seconds
- [ ] Database queries use indexes efficiently
- [ ] No N+1 query issues

---

## 🚨 ROLLBACK PROCEDURE

If issues occur during deployment:

### Immediate Rollback (Quick)

```bash
# Stop the application
pm2 stop escalation-tracker  # or your method

# Revert to previous code
git revert HEAD~1
npm install
npm run build

# Restart application
pm2 start escalation-tracker
```

### Complete Rollback (Database Too)

```bash
# 1. Restore database from backup
pg_restore -U your_user -d your_database backup_file.dump

# 2. Revert code
git revert HEAD~1
npm install
npm run build

# 3. Restart application
pm2 start escalation-tracker
```

### Database-Only Rollback

```sql
-- Drop the reassignment_requests table
DROP TABLE IF EXISTS reassignment_requests;

-- Drop the partial dedupe index
DROP INDEX IF EXISTS idx_complaints_dedupe_key_open;
```

---

## 📊 POST-DEPLOYMENT MONITORING

### Key Metrics to Monitor

1. **Application Health**
   - Error rate (should be < 1%)
   - Response time (should be < 500ms)
   - Uptime (should be 99.9%+)

2. **Database Health**
   - Query performance (monitor slow queries)
   - Connection pool utilization
   - Disk space usage

3. **Email Delivery**
   - Brevo API response times
   - Email delivery success rate (should be > 99%)
   - Bounce rates

### Monitoring Commands

```bash
# Check application logs
pm2 logs escalation-tracker

# Monitor database connections
psql -c "SELECT datname, count(*) FROM pg_stat_activity GROUP BY datname;"

# Check disk space
df -h

# Check for database errors
tail -f /var/log/postgresql/postgresql.log
```

---

## 🔍 COMMON ISSUES & SOLUTIONS

### Issue 1: Migration Script Fails

**Error:** `ERROR: relation "complaints" does not exist`

**Solution:** The migration script depends on existing tables. Ensure database is initialized first.

```bash
# Check if tables exist
psql -U your_user -d your_database -c "\dt"
```

### Issue 2: Email Notifications Not Sending

**Error:** `Failed to send email: Brevo API key is not configured`

**Solution:** 
1. Verify BREVO_API_KEY environment variable is set
2. Restart application after setting environment variable
3. Check Brevo API key is valid (try a test email manually)

```bash
# Verify environment variable
echo $BREVO_API_KEY
```

### Issue 3: Status Transition Errors

**Error:** `Cannot transition from RESOLVED to IN_PROGRESS`

**Solution:** This is expected behavior. Only valid transitions are allowed:
- RESOLVED can only go to: REOPENED or CLOSED
- Students can only reopen (not transition to other states)

Check the ComplaintService.validateStatusTransition() method for valid transitions.

### Issue 4: Permissions Denied on Endpoints

**Error:** `403: You do not have permission to perform this action`

**Solution:** 
1. Verify user role in database
2. Check RBAC middleware in route handlers
3. Confirm role-based access rules in requireRole() calls

```sql
-- Check user role
SELECT id, email, role FROM users WHERE email = 'user@example.com';
```

---

## 📞 SUPPORT & ESCALATION

For issues not covered in this guide:

1. Check the IMPLEMENTATION_REPORT.md for architectural details
2. Review the AUDIT_CHECKLIST.md for feature completeness
3. Examine logs for specific error messages
4. Contact the development team with:
   - Error message and full stack trace
   - Steps to reproduce
   - Environment details (staging/production)
   - Recent changes deployed

---

## 📅 Post-Deployment Tasks

- [ ] **Day 1:** Monitor application for errors and email delivery
- [ ] **Day 2:** Run comprehensive manual testing on new features
- [ ] **Week 1:** Collect feedback from supervisors and team members
- [ ] **Week 2:** Fine-tune email notification frequency based on feedback
- [ ] **Month 1:** Review system-wide metrics and performance

---

## ✅ DEPLOYMENT SUCCESS CRITERIA

Your deployment is successful when:

✅ All database migrations applied successfully  
✅ Application starts without errors  
✅ All API endpoints return correct responses  
✅ RBAC is enforced on all protected endpoints  
✅ Email notifications send for key events  
✅ Dashboard metrics display correctly  
✅ Users can complete complaint lifecycle (create → resolve → reopen → close)  
✅ Supervisors can manage reassignment requests  
✅ Team members can request reassignments  
✅ No JavaScript errors in browser console  
✅ Performance is within acceptable limits  

---

**Document Version:** 1.0  
**Last Updated:** 2026-08-27  
**Next Review:** After initial production deployment  
