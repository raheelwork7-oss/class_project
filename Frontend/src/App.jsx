import { useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { BookOpen, ChevronLeft, CircleUserRound, Clock3, GraduationCap, LoaderCircle, LogOut, Plus, Search, ShieldCheck, Trash2 } from 'lucide-react'
import { Toaster, toast } from 'react-hot-toast'
import api, { getErrorMessage } from './api'
import AuthProvider from './AuthProvider'
import useAuth from './useAuth'
import ProtectedRoute from './ProtectedRoute'

const inputClass = 'w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-emerald-400/70 focus:ring-2 focus:ring-emerald-400/10'
const buttonClass = 'inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60'

function Loading({ label = 'Loading…' }) {
  return <div className="flex min-h-56 items-center justify-center gap-3 text-sm text-slate-400"><LoaderCircle className="animate-spin text-emerald-300" size={18} />{label}</div>
}

function AppShell() {
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  async function logout() {
    try {
      await api.post('/auth/logout')
      setUser(null)
      toast.success('Signed out successfully.')
      navigate('/login')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <div className="min-h-screen bg-[#080b09] text-slate-100">
      <header className="sticky top-0 z-20 border-b border-white/[0.07] bg-[#090d0b]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link to="/" className="flex items-center gap-3 font-bold tracking-[0.18em]">
            <span className="grid size-9 place-items-center rounded-xl border border-emerald-300/40 bg-emerald-300/10 text-emerald-300"><GraduationCap size={19} /></span>
            <span>COURSE<span className="text-emerald-300">FLOW</span></span>
          </Link>
          <nav className="flex items-center gap-2 sm:gap-5">
            <Link to="/courses" className={`rounded-lg px-3 py-2 text-sm transition hover:text-emerald-300 ${location.pathname.startsWith('/courses') ? 'text-emerald-300' : 'text-slate-400'}`}>Courses</Link>
            {user ? (
              <>
                <Link to="/" className="hidden text-sm text-slate-400 transition hover:text-white sm:block">Dashboard</Link>
                <span className="hidden items-center gap-2 text-sm text-slate-300 md:flex"><CircleUserRound size={16} className="text-emerald-300" />{user.name}</span>
                <button onClick={logout} aria-label="Sign out" className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 transition hover:border-red-400/40 hover:text-red-300"><LogOut size={15} /><span className="hidden sm:inline">Sign out</span></button>
              </>
            ) : (
              <Link to="/login" className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-200 transition hover:border-emerald-300/40 hover:text-emerald-300">Sign in</Link>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12"><Outlet /></main>
    </div>
  )
}

function AuthLayout({ title, description, children }) {
  return (
    <main className="grid min-h-screen bg-[#080b09] text-slate-100 lg:grid-cols-[1fr_1fr]">
      <section className="relative hidden overflow-hidden border-r border-white/[0.07] bg-[radial-gradient(ellipse_at_25%_80%,rgba(34,197,94,0.18),transparent_50%),radial-gradient(ellipse_at_90%_10%,rgba(239,68,68,0.12),transparent_35%),#0b100d] p-12 lg:flex lg:flex-col lg:justify-between xl:p-16">
        <Link to="/" className="flex items-center gap-3 font-bold tracking-[0.2em]"><span className="grid size-10 place-items-center rounded-xl border border-emerald-300/40 text-emerald-300"><GraduationCap /></span>COURSEFLOW</Link>
        <div className="relative z-10 max-w-lg">
          <span className="text-xs font-bold tracking-[0.2em] text-emerald-300">LEARN WITHOUT LIMITS</span>
          <h1 className="mt-5 font-[Manrope,sans-serif] text-6xl font-semibold leading-[1.08] tracking-tight xl:text-7xl">Your next skill<br />starts <span className="text-emerald-300">here.</span></h1>
          <p className="mt-6 max-w-md text-base leading-7 text-slate-400">Find the right course, keep your progress moving, and make learning part of your everyday.</p>
          <div className="mt-10 flex items-center gap-3 text-sm text-slate-400"><ShieldCheck size={18} className="text-emerald-300" /> A focused home for your learning journey</div>
        </div>
        <div className="flex items-center justify-between text-[10px] font-semibold tracking-[0.18em] text-slate-600"><span>COURSE MANAGEMENT SYSTEM</span><span>01 / 03</span></div>
        <div className="pointer-events-none absolute -bottom-40 -right-28 size-[500px] rounded-full border border-emerald-300/10 shadow-[0_0_100px_rgba(34,197,94,0.08)]" />
      </section>
      <section className="flex min-h-screen items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-12 flex w-fit items-center gap-2 font-bold tracking-[0.16em] lg:hidden"><GraduationCap className="text-emerald-300" />COURSEFLOW</Link>
          <span className="text-xs font-bold tracking-[0.18em] text-emerald-300">MEMBER ACCESS</span>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight">{title}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
          <div className="mt-8">{children}</div>
        </div>
      </section>
    </main>
  )
}

function AuthField({ label, ...props }) {
  return <label className="grid gap-2 text-sm font-medium text-slate-300">{label}<input className={inputClass} {...props} /></label>
}

function OAuthButtons() {
  const [availability, setAvailability] = useState({ google: false, github: false, loading: true, error: false })

  useEffect(() => {
    let active = true
    api.get('/auth/oauth/providers')
      .then(({ data }) => {
        if (active) setAvailability({ google: data.google === true, github: data.github === true, loading: false, error: false })
      })
      .catch(() => {
        if (active) setAvailability({ google: false, github: false, loading: false, error: true })
      })
    return () => { active = false }
  }, [])

  const buttonClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-emerald-300/40 hover:bg-white/[0.07] hover:text-white disabled:cursor-not-allowed disabled:opacity-50'

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" disabled={!availability.google} onClick={() => window.location.assign('/api/auth/google')} className={buttonClass}><span className="text-lg font-bold text-sky-400">G</span>Google</button>
        <button type="button" disabled={!availability.github} onClick={() => window.location.assign('/api/auth/github')} className={buttonClass}><span className="text-xs font-bold">GH</span>GitHub</button>
      </div>
      {availability.error
        ? <p className="mt-3 text-center text-xs text-amber-300">Could not check social sign-in setup. Use email or reload the page.</p>
        : !availability.loading && !availability.google && !availability.github
          ? <p className="mt-3 text-center text-xs text-slate-500">Social sign-in needs Google/GitHub OAuth credentials in Backend/.env.</p>
          : null}
      <div className="my-6 flex items-center gap-3 text-xs text-slate-500"><span className="h-px flex-1 bg-white/10" />or continue with email<span className="h-px flex-1 bg-white/10" /></div>
    </>
  )
}

function LoginPage() {
  const [busy, setBusy] = useState(false)
  const { refreshUser } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const oauthError = searchParams.get('oauthError')
  const emailFromSignup = location.state?.email || ''

  useEffect(() => {
    if (!oauthError) return
    const messages = {
      google_not_configured: 'Google sign-in is not configured on the backend yet.',
      github_not_configured: 'GitHub sign-in is not configured on the backend yet.',
      oauth_cancelled: 'Social sign-in was cancelled.',
      oauth_failed: 'Social sign-in failed. Please try again.',
    }
    toast.error(messages[oauthError] || 'Social sign-in failed. Please try again.')
    navigate('/login', { replace: true, state: location.state })
  }, [oauthError, navigate, location.state])

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    try {
      await api.post('/auth/login', Object.fromEntries(new FormData(event.currentTarget)))
      await refreshUser()
      toast.success('Welcome back.')
      navigate(location.state?.from?.pathname || '/', { replace: true })
    } catch (error) {
      toast.error(getErrorMessage(error))
      if (error.response?.status === 403 && emailFromSignup) {
        navigate(`/verify-email?email=${encodeURIComponent(emailFromSignup)}`)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Welcome back" description="Sign in to continue your learning journey.">
      <OAuthButtons />
      <form onSubmit={submit} className="grid gap-5">
        <AuthField label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
        <AuthField label="Password" name="password" type="password" autoComplete="current-password" placeholder="Your password" required />
        <div className="-mt-2 flex justify-end"><Link to="/forgot-password" className="text-xs font-medium text-emerald-300 hover:text-emerald-200">Forgot password?</Link></div>
        <button className={buttonClass} disabled={busy}>{busy ? <LoaderCircle className="animate-spin" size={17} /> : null}Sign in</button>
      </form>
      <p className="mt-7 text-center text-sm text-slate-400">New to CourseFlow? <Link to="/signup" className="font-semibold text-emerald-300 hover:text-emerald-200">Create an account</Link></p>
    </AuthLayout>
  )
}

function SignupPage() {
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form))
    if (values.password !== values.confirmPassword) {
      toast.error('Your passwords do not match.')
      return
    }
    setBusy(true)
    try {
      const { data } = await api.post('/auth/signup', { name: values.name, email: values.email, password: values.password })
      toast.success(data.message)
      if (data.requiresEmailVerification) {
        navigate(`/verify-email?email=${encodeURIComponent(values.email.trim().toLowerCase())}`)
      } else {
        navigate('/login', { state: { email: values.email.trim().toLowerCase() } })
      }
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Create your account" description="Join CourseFlow and get started with a new course.">
      <OAuthButtons />
      <form onSubmit={submit} className="grid gap-4">
        <AuthField label="Full name" name="name" autoComplete="name" placeholder="Your name" minLength={2} maxLength={80} required />
        <AuthField label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
        <AuthField label="Password" name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" minLength={8} maxLength={128} required />
        <AuthField label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" placeholder="Enter your password again" minLength={8} maxLength={128} required />
        <button className={`${buttonClass} mt-2`} disabled={busy}>{busy ? <LoaderCircle className="animate-spin" size={17} /> : null}Create account</button>
      </form>
      <p className="mt-7 text-center text-sm text-slate-400">Already have an account? <Link to="/login" className="font-semibold text-emerald-300 hover:text-emerald-200">Sign in</Link></p>
    </AuthLayout>
  )
}

function VerifyEmailPage() {
  const [busy, setBusy] = useState(false)
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState(searchParams.get('email') || '')
  const navigate = useNavigate()

  async function verify(event) {
    event.preventDefault()
    setBusy(true)
    try {
      await api.post('/auth/verify-email', { email, otp: new FormData(event.currentTarget).get('otp') })
      toast.success('Email verified. You can sign in now.')
      navigate('/login')
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function resend() {
    try {
      const { data } = await api.post('/auth/resend-otp', { email })
      toast.success(data.message)
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <AuthLayout title="Verify your email" description="Enter the 6-digit code we sent to your email address.">
      <form onSubmit={verify} className="grid gap-5">
        <AuthField label="Email address" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
        <AuthField label="Verification code" name="otp" inputMode="numeric" pattern="[0-9]{6}" minLength={6} maxLength={6} placeholder="000000" required />
        <button className={buttonClass} disabled={busy}>{busy ? <LoaderCircle className="animate-spin" size={17} /> : null}Verify email</button>
      </form>
      <button onClick={resend} className="mt-5 w-full text-center text-sm text-emerald-300 hover:text-emerald-200">Resend verification code</button>
      <p className="mt-6 text-center text-sm text-slate-400"><Link to="/login" className="inline-flex items-center gap-1 hover:text-white"><ChevronLeft size={15} /> Back to sign in</Link></p>
    </AuthLayout>
  )
}

function ForgotPasswordPage() {
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    try {
      const { data } = await api.post('/auth/forgot-password', Object.fromEntries(new FormData(event.currentTarget)))
      toast.success(data.message)
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Reset your password" description="We’ll email you a secure link if your account exists.">
      <form onSubmit={submit} className="grid gap-5">
        <AuthField label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
        <button className={buttonClass} disabled={busy}>{busy ? <LoaderCircle className="animate-spin" size={17} /> : null}Send reset link</button>
      </form>
      <p className="mt-7 text-center text-sm"><Link to="/login" className="inline-flex items-center gap-1 text-slate-400 hover:text-white"><ChevronLeft size={15} /> Back to sign in</Link></p>
    </AuthLayout>
  )
}

function ResetPasswordPage() {
  const [busy, setBusy] = useState(false)
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  async function submit(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    if (values.password !== values.confirmPassword) {
      toast.error('Your passwords do not match.')
      return
    }
    setBusy(true)
    try {
      await api.post('/auth/reset-password', { token: searchParams.get('token'), password: values.password })
      toast.success('Password updated. Sign in with your new password.')
      navigate('/login')
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Choose a new password" description="Use a new password with at least 8 characters.">
      <form onSubmit={submit} className="grid gap-5">
        <AuthField label="New password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
        <AuthField label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
        <button className={buttonClass} disabled={busy}>{busy ? <LoaderCircle className="animate-spin" size={17} /> : null}Update password</button>
      </form>
    </AuthLayout>
  )
}

function DashboardPage() {
  const { user } = useAuth()
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/courses?limit=6')
      .then(({ data }) => setCourses(data.courses))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-3xl border border-emerald-300/15 bg-[radial-gradient(ellipse_at_90%_20%,rgba(34,197,94,0.14),transparent_40%),linear-gradient(120deg,#111914,#0c100e)] p-7 sm:p-10">
        <div className="relative z-10 max-w-2xl">
          <span className="text-xs font-bold tracking-[0.18em] text-emerald-300">YOUR LEARNING SPACE</span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-5xl">Good to see you, {user.name.split(' ')[0]}.</h1>
          <p className="mt-3 max-w-lg leading-7 text-slate-400">Every course is a chance to move forward. What would you like to learn today?</p>
          <Link to="/courses" className={`${buttonClass} mt-7`}>Explore courses <BookOpen size={17} /></Link>
        </div>
        <GraduationCap className="absolute -bottom-7 -right-5 size-48 text-emerald-300/[0.07] sm:size-64" strokeWidth={1} />
      </section>

      <section>
        <div className="mb-5 flex items-end justify-between gap-4">
          <div><p className="text-xs font-bold tracking-[0.17em] text-slate-500">KEEP EXPLORING</p><h2 className="mt-2 text-2xl font-semibold">Recently added courses</h2></div>
          <Link to="/courses" className="text-sm text-emerald-300 hover:text-emerald-200">View all</Link>
        </div>
        {loading ? <Loading /> : courses.length ? <CourseGrid courses={courses} /> : <EmptyCourses />}
      </section>
      <Link to="/change-password" className="text-sm text-slate-500 hover:text-emerald-300">Change your password</Link>
    </div>
  )
}

function EmptyCourses() {
  return <div className="rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center"><BookOpen className="mx-auto text-slate-500" /><p className="mt-3 text-sm text-slate-400">No courses yet. Add the first one to get started.</p><Link to="/courses/new" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-300"><Plus size={16} />Add a course</Link></div>
}

function CourseGrid({ courses }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {courses.map((course) => <CourseCard course={course} key={course._id} />)}
    </div>
  )
}

function CourseCard({ course }) {
  return (
    <Link to={`/courses/${encodeURIComponent(course.courseName)}`} className="group rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 transition hover:-translate-y-0.5 hover:border-emerald-300/30 hover:bg-white/[0.045]">
      <div className="flex items-center justify-between gap-2"><span className="rounded-full border border-emerald-300/20 bg-emerald-300/[0.07] px-3 py-1 text-[10px] font-semibold text-emerald-300">{course.category}</span><span className="text-xs text-slate-500">{course.level}</span></div>
      <h3 className="mt-5 text-lg font-semibold text-slate-100 transition group-hover:text-emerald-200">{course.courseName}</h3>
      <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-slate-400">{course.description}</p>
      <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4 text-xs text-slate-500"><span className="inline-flex items-center gap-1.5"><CircleUserRound size={14} />{course.instructor}</span><span className="inline-flex items-center gap-1.5"><Clock3 size={14} />{course.duration}</span></div>
    </Link>
  )
}

function CoursesPage() {
  const { user } = useAuth()
  const [courses, setCourses] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/courses')
      .then(({ data }) => setCourses(data.courses))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }, [])

  const filtered = courses.filter((course) => `${course.courseName} ${course.category} ${course.instructor}`.toLowerCase().includes(search.toLowerCase()))
  return (
    <section>
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div><p className="text-xs font-bold tracking-[0.17em] text-emerald-300">EXPLORE</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">All courses</h1><p className="mt-2 text-sm text-slate-400">Find your next skill and get learning.</p></div>
        {user && <Link to="/courses/new" className={buttonClass}><Plus size={17} />Add course</Link>}
      </div>
      <label className="mt-8 flex max-w-lg items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4"><Search size={17} className="text-slate-500" /><input className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-slate-500" placeholder="Search courses, categories, instructors…" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      <div className="mt-7">{loading ? <Loading /> : filtered.length ? <CourseGrid courses={filtered} /> : <p className="rounded-2xl border border-white/10 p-8 text-center text-sm text-slate-400">No courses match your search.</p>}</div>
    </section>
  )
}

function CourseDetailPage() {
  const { courseName } = useParams()
  const { user } = useAuth()
  const [course, setCourse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    api.get(`/courses/${encodeURIComponent(courseName)}`)
      .then(({ data }) => setCourse(data.course))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }, [courseName])

  async function removeCourse() {
    if (!window.confirm(`Delete "${course.courseName}"? This cannot be undone.`)) return
    setDeleting(true)
    try {
      await api.delete(`/courses/${course._id}`)
      toast.success('Course deleted.')
      window.location.assign('/courses')
    } catch (error) {
      toast.error(getErrorMessage(error))
      setDeleting(false)
    }
  }

  if (loading) return <Loading />
  if (!course) return <div className="rounded-2xl border border-white/10 p-8 text-center text-slate-400">Course not found.</div>
  const canManage = user && course.createdBy?._id === user.id
  return (
    <article className="mx-auto max-w-3xl">
      <Link to="/courses" className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white"><ChevronLeft size={16} />All courses</Link>
      <div className="mt-6 rounded-3xl border border-white/[0.08] bg-[radial-gradient(ellipse_at_95%_0%,rgba(34,197,94,0.12),transparent_38%),#0d120f] p-7 sm:p-10">
        <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-emerald-300/10 px-3 py-1 text-xs font-semibold text-emerald-300">{course.category}</span><span className="text-xs text-slate-500">{course.level}</span></div>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">{course.courseName}</h1>
        <p className="mt-5 whitespace-pre-wrap leading-7 text-slate-300">{course.description}</p>
        <div className="mt-8 grid gap-4 border-t border-white/10 pt-6 sm:grid-cols-3">
          <DetailItem label="Instructor" value={course.instructor} /><DetailItem label="Duration" value={course.duration} /><DetailItem label="Price" value={Number(course.price) === 0 ? 'Free' : `$${Number(course.price).toFixed(2)}`} />
        </div>
        {canManage && <div className="mt-8 flex gap-3 border-t border-white/10 pt-6"><Link to={`/courses/${course._id}/edit`} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm hover:border-emerald-300/40 hover:text-emerald-300">Edit course</Link><button onClick={removeCourse} disabled={deleting} className="inline-flex items-center gap-2 rounded-xl border border-red-400/20 px-4 py-2.5 text-sm text-red-300 hover:bg-red-400/10 disabled:opacity-50"><Trash2 size={15} />{deleting ? 'Deleting…' : 'Delete course'}</button></div>}
      </div>
    </article>
  )
}

function DetailItem({ label, value }) {
  return <div><p className="text-xs text-slate-500">{label}</p><p className="mt-1 font-medium text-slate-200">{value}</p></div>
}

const emptyCourse = { courseName: '', description: '', instructor: '', duration: '', level: 'Beginner', category: '', price: '0' }

function CourseFormPage({ editing = false }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [values, setValues] = useState(emptyCourse)
  const [loading, setLoading] = useState(editing)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!editing) return
    api.get(`/courses/id/${id}`)
      .then(({ data }) => setValues({ ...data.course, price: String(data.course.price) }))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }, [editing, id])

  function update(event) {
    setValues((previous) => ({ ...previous, [event.target.name]: event.target.value }))
  }

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    try {
      const request = editing ? api.put(`/courses/${id}`, values) : api.post('/courses', values)
      const { data } = await request
      toast.success(editing ? 'Course updated.' : 'Course created.')
      navigate(`/courses/${encodeURIComponent(data.course.courseName)}`)
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Loading />
  return (
    <section className="mx-auto max-w-3xl">
      <Link to="/courses" className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white"><ChevronLeft size={16} />All courses</Link>
      <h1 className="mt-5 text-3xl font-semibold">{editing ? 'Update course' : 'Add a course'}</h1>
      <p className="mt-2 text-sm text-slate-400">{editing ? 'Keep the course details current.' : 'Share a new learning opportunity.'}</p>
      <form onSubmit={submit} className="mt-7 grid gap-5 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:grid-cols-2 sm:p-7">
        <AuthField label="Course name" name="courseName" value={values.courseName} onChange={update} minLength={2} maxLength={120} required />
        <AuthField label="Instructor" name="instructor" value={values.instructor} onChange={update} minLength={2} maxLength={120} required />
        <AuthField label="Category" name="category" value={values.category} onChange={update} minLength={2} maxLength={80} required />
        <AuthField label="Duration" name="duration" value={values.duration} onChange={update} placeholder="e.g. 8 weeks" maxLength={60} required />
        <label className="grid gap-2 text-sm font-medium text-slate-300">Level<select className={inputClass} name="level" value={values.level} onChange={update}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
        <AuthField label="Price (USD)" name="price" type="number" min="0" step="0.01" value={values.price} onChange={update} required />
        <label className="grid gap-2 text-sm font-medium text-slate-300 sm:col-span-2">Description<textarea className={`${inputClass} min-h-36 resize-y`} name="description" value={values.description} onChange={update} minLength={10} maxLength={5000} required /></label>
        <button className={`${buttonClass} sm:col-span-2`} disabled={busy}>{busy ? <LoaderCircle className="animate-spin" size={17} /> : null}{editing ? 'Save changes' : 'Create course'}</button>
      </form>
    </section>
  )
}

function ChangePasswordPage() {
  const { setUser } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    if (values.newPassword !== values.confirmPassword) {
      toast.error('Your new passwords do not match.')
      return
    }
    setBusy(true)
    try {
      await api.post('/auth/change-password', values)
      setUser(null)
      toast.success('Password changed. Please sign in again.')
      navigate('/login')
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return <AuthLayout title="Change your password" description="Confirm your current password to set a new one."><form onSubmit={submit} className="grid gap-5"><AuthField label="Current password" name="currentPassword" type="password" autoComplete="current-password" required /><AuthField label="New password" name="newPassword" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /><AuthField label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /><button className={buttonClass} disabled={busy}>{busy ? <LoaderCircle className="animate-spin" size={17} /> : null}Change password</button></form></AuthLayout>
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route element={<AppShell />}>
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/courses/:courseName" element={<CourseDetailPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/change-password" element={<ChangePasswordPage />} />
          <Route path="/courses/new" element={<CourseFormPage />} />
          <Route path="/courses/:id/edit" element={<CourseFormPage editing />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" toastOptions={{ duration: 4000, style: { background: '#111914', color: '#f1f5f1', border: '1px solid #29352d' } }} />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
