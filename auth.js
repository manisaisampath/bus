async function authLoginStudent(rollNo, password) {
    const email = `${rollNo.toUpperCase()}@bustrack.edu`;
    const { error } = await db.auth.signInWithPassword({ email, password });
    if (error) throw new Error('Invalid roll number or password');
    const { data: profile } = await db
        .from('student_profiles')
        .select('*, buses(*)')
        .eq('roll_no', rollNo.toUpperCase())
        .single();
    if (profile) localStorage.setItem('studentProfile', JSON.stringify(profile));
    localStorage.setItem('userRole', 'student');
    window.location.href = 'student.html';
}

async function authLoginAdmin(password) {
    const { error } = await db.auth.signInWithPassword({
        email: 'admin@bustrack.edu', password
    });
    if (error) throw new Error('Invalid admin password');
    localStorage.setItem('userRole', 'admin');
    window.location.href = 'admin.html';
}

async function authLoginDriver(password) {
    const { error } = await db.auth.signInWithPassword({
        email: 'driver@bustrack.edu', password
    });
    if (error) throw new Error('Invalid driver password');
    localStorage.setItem('userRole', 'driver');
    window.location.href = 'driver.html';
}

async function authLogout() {
    await db.auth.signOut();
    localStorage.clear();
    window.location.href = 'index.html';
}

async function requireAuth(expectedRole) {
    const { data: { session } } = await db.auth.getSession();
    if (!session) { window.location.href = 'index.html'; return false; }
    const role = localStorage.getItem('userRole');
    if (role !== expectedRole) { window.location.href = 'index.html'; return false; }
    return true;
}
