# ttgen — UI: what is on each page

Plain look everywhere: white background, black text, black buttons (white text), plain tables and forms, one small CSS file. `← Back` link top-left on every sub-page. `/` is a public home; everything under `/admin` needs Google sign-in; `/join/...` and `/v/...` are public.

## Shared pieces

**Timetable grid** (used in views, viewer and PDF): rows = days (Mon–Sat), columns = periods, light-grey headers. Each cell: subject on line 1, teacher on line 2 (class on line 2 in teacher view). Linked subjects stack in the same cell (`CS – T1` / `Bio – T2`). Fixed blocks (e.g. `CCA`) and `Proxy` cells are black with white text; fixed cells have no teacher. Empty cells blank. In the substituted view, changed cells are light yellow.

**Availability grid:** days (Mon–Sat) × periods, click a cell to toggle: white = off, black = on. Fixed blocks show as grey locked cells with the block name. Button **Apply Monday to All**.

## Admin pages

### `/login`
- Title "ttgen" and one line: "Admin sign-in".
- **Sign in with Google** button. After sign-in it always goes to `/admin`.
- Any Google account can sign in; each one gets its own data sheet in its own Drive (created on first sign-in, reused afterwards).

### `/` Home (public)
- Title "ttgen", one line: "Timetable generator for schools."
- Black **Admin sign-in** button → `/login`.
- Lines: "Teachers: use the link your admin sent you." and "Viewing a timetable? Use the link from your school."

### `/admin` Dashboard (admin)
- Title "Timetable Management", signed-in email and **Sign out** top-right.
- Buttons: **1. Update Details**, **2. Generate Master Timetable**, **3. View Timetables**, **4. Manage Substitutions**, **5. Share**.
- On the first sign-in the app creates and seeds the sheet in this Google account's Drive, showing "Setting up your timetable…" until it is ready. Later sign-ins reuse that same sheet.
- Generate asks to confirm, runs, then shows a result box: done message, number of study and proxy periods, and a **Warnings** list (e.g. "Class teacher T1 is unavailable on Wednesday P1; slot filled normally.").

### `/admin/details`
- Three buttons: **Manage Teachers**, **Manage Classes**, **Manage Class Timings**.
- **Load default classes and periods** button: adds the 48 default classes (1A–12D), 8 periods (P1–P8) and the CCA fixed blocks (Saturday P1/P2) if missing; safe to click more than once.

### `/admin/teachers` (list)
- **Add New Teacher** button.
- **Teacher invite** box: **Create teacher invite link** (or, once created, the link with **Copy**, **Regenerate**, **Close/Open submissions**) and a **Pending (n)** button.
- Table: ID, Name, Class teacher of, Subjects (short), **Edit**, **Delete** (confirm). Empty: "No teachers found. Add one!"

### `/admin/teachers/new` and `/admin/teachers/[id]` (form)
- Teacher ID (new: typed; edit: read-only), Teacher Name.
- **Is Class Teacher?** checkbox + class dropdown.
- **Subject Assignments:** Class dropdown + Subject dropdown (typing a new subject asks to create it), **+ Add**, list of added rows with remove.
- **Weekly Availability** grid.
- **Save / Update Teacher**.

### `/admin/teachers/pending`
- One card per submission: name, class teacher of, classes + subjects, availability summary.
- Change requests (from "Already submitted? Edit") show **old vs new** side by side.
- Buttons per card: **Approve**, **Edit**, **Reject**. At the top: **Approve all**.
- Warning on a card if the name looks like a duplicate of an existing teacher, or if a typed new subject (including a fixed-block name such as CCA) already exists.
- On approve: teacher id is generated and shown; new subjects are created if needed.
- Empty: "No pending submissions."

### `/admin/classes` and `/admin/classes/new|[id]`
- List: **Add New Class**, rows with **Edit** / **Delete** (confirm).
- Form: Class ID (new only), Class Name, **Linked Subjects:** pick two subjects + **+ Add Link** (self-link rejected; help text: "Linked subjects run in the same period"), list of links with remove, **Save / Update Class**.

### `/admin/periods`, `/admin/periods/new|[id]` and `/admin/periods/fixed/new|[id]`
- **Fixed periods** section: **Add New Fixed Period**; table Name, Days, Periods, Time (start–end) and **Edit** / **Delete** (confirm).
- Fixed-period form: Name, Days (Mon–Sat checkboxes), Periods (checkboxes), **Save / Update Fixed Period**. A fixed block is placed for every class on each chosen day+period with no teacher. CCA uses subject `S_CCA`; other names use `F_` + name slug.
- **Periods** section: **Add New Period**; columns Period ID, Time (start–end), **Edit** / **Delete** (confirm).
- Period form: Period ID, Start Time, End Time (`HH:MM`), **Save / Update Period**.

### `/admin/substitutions`
- **Add Teacher to Absent List:** teacher dropdown + **+ Add**.
- **Generate Temporary Substitution Timetable** button, then a result line.
- **Current Absent List** with **Delete** per entry.

### `/admin/view` (menu)
- **View Master Timetable (by Class)**, **(by Teacher)**, **View Substituted Timetable (by Class)**, **(by Teacher)**.

### `/admin/view/[mode]` (display)
- Dropdown: Class, Teacher, affected Class, or Absent Teacher depending on mode.
- Buttons top-right: **Download PDF (this class)**, **Download PDF (all classes)**, **Export CSV**.
- The timetable grid. Substituted-by-class lists only classes with a change. Substituted-by-teacher is a report: each cell shows the original subject/class and `Cover: …`.

### `/admin/share`
- Status line: Sharing is **on/off**.
- **Turn on sharing** / **Turn off sharing** button.
- When on: the viewer link (`/v/<sheet-id>`) with **Copy**, and a note "Anyone with this link can view timetables."
- Link to open the Google Sheet in Drive.

## Public pages

### `/join/[secret]` (teacher form)
- Title "Teacher details", one line of instructions.
- If submissions are closed or the link is invalid: a plain message instead of the form.
- Fields: **Name**; **Class teacher of** (optional dropdown); **Class + Subject rows** (dropdowns, **+ Add row**, remove; the subject dropdown starts on **Select subject...**, hides the built-in CCA / Study Period / Proxy subjects and fixed-block subjects, and **Other…** reveals an inline **Subject name** text box; names are trimmed/normalised); **Weekly availability** grid with fixed blocks locked and **Apply Monday to All**.
- **Submit** button. After: "Sent to the admin for approval."
- **Already submitted? Edit** button: opens a search box. The teacher types a name, a subject or a number; a list pops up with columns **No.**, **Name**, **Subject(s)** (Pending entries show "Pending" for No.). Tapping a row fills the form with that entry. **Submit changes** sends a change request: "Sent to the admin for approval."

### `/v/[sheetId]` (viewer home)
- Title "Timetables" and four links: **Master Timetable (by Class)**, **(by Teacher)**, **Substituted Timetable (by Class)**, **(by Teacher)**.
- Footer: "Request a change: contact admin."
- If sharing is off: "Timetables are not available right now."

### `/v/[sheetId]/[mode]` (viewer display)
- Same as the admin display page but read-only: dropdown, **Download PDF (this class)**, **Download PDF (all classes)**, **Export CSV**, and the grid. No edit controls.
- Substituted views say "No substitutions generated" if the admin has not generated any.

## PDF (class-wise)
- Landscape A4. One class per page: heading with the class name, then the grid (days as rows, periods as columns, subject then teacher in each cell, linked subjects stacked, fixed blocks/`Proxy` black with white text).
- **This class:** one page. **All classes:** one page per class in a single file.
- Substituted view: changed cells light yellow.
