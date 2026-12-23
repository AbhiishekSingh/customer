import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { fmtDateTime } from './ui'
import Icon from './Icon'
import { useEscape } from '../lib/useEscape'
import { APP_NAME, APP_LOGO } from '../lib/brand'

const NAV_HOME = ['/dashboard', 'Home', 'home']
const NAV = [
  {
    id: 'masters',
    label: 'Masters',
    items: [
      ['/customers', 'Customers', 'users'],
      ['/fabrics', 'Items', 'grid'],
      ['/users', 'Users & roles', 'shield', 'admin'],
    ],
  },
  // Each former "Categories" card is its own page with its own link here (Urvish's final-review
  // point 1 — "Give all masters in a separate link"), grouped under one collapsible section so the
  // main Masters group above doesn't get crowded with 10 extra entries.
  {
    id: 'masters2',
    label: 'Other Masters',
    items: [
      ['/masters/gender', 'Gender', 'users'],
      ['/masters/season', 'Season', 'calendar'],
      ['/masters/story', 'Story', 'file'],
      ['/masters/supplier', 'Supplier', 'send'],
      ['/masters/fabric-category', 'Fabric Category', 'grid'],
      ['/masters/fabric-type', 'Fabric Type', 'grid'],
      ['/masters/print-type', 'Print Type', 'grid'],
      ['/masters/customer-category', 'Customer categories', 'list'],
      ['/masters/color', 'Colors', 'list'],
      ['/masters/countries-states', 'Countries & States', 'flag'],
    ],
  },
  {
    id: 'ops',
    label: 'Operations',
    items: [
      ['/entry', 'Customer Visit Entry', 'plus'],
      ['/visits', 'Follow-ups', 'mail'],
      ['/register', 'Swatch Register', 'layers'],
    ],
  },
  { id: 'gov', label: 'Governance', items: [['/blacklist', 'Blacklist', 'flag'], ['/outbox', 'Sent Emails', 'send']] },
  { id: 'insights', label: 'Insights', role: 'mgr', items: [['/reports', 'Reports', 'bar-chart'], ['/activity', 'Activity log', 'activity']] },
  { id: 'admin', label: 'Admin', role: 'admin', items: [['/settings', 'Settings', 'settings']] },
]

function isMgr(role) {
  return role === 'manager' || role === 'admin' || role === 'top'
}
function isAdmin(role) {
  return role === 'admin' || role === 'top'
}

function NotificationBell() {
  const navigate = useNavigate()
  const [notifs, setNotifs] = useState([])
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  function load() {
    api.get('/notifications').then(setNotifs).catch(() => {})
  }

  useEffect(() => {
    load()
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (!open) return
    function onDoc(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  useEscape(open, () => setOpen(false))

  const unread = notifs.filter((n) => !n.read).length

  async function openNotif(n) {
    if (!n.read) {
      api.post(`/notifications/${n.id}/read`).catch(() => {})
      setNotifs((ns) => ns.map((x) => (x.id === n.id ? { ...x, read: true } : x)))
    }
    setOpen(false)
    if (n.link) navigate(n.link)
  }

  async function markAllRead() {
    try {
      await api.post('/notifications/read-all')
      setNotifs((ns) => ns.map((n) => ({ ...n, read: true })))
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="bell-wrap" ref={ref} style={{ position: 'relative' }}>
      <button
        className="btn sm ghost icon-btn"
        type="button"
        onClick={() => setOpen((o) => !o)}
        title="Notifications"
        style={{ position: 'relative' }}
      >
        <Icon name="bell" size={17} />
        {unread ? <span className="badge hot">{unread > 9 ? '9+' : unread}</span> : null}
      </button>
      {open ? (
        <div className="bell-panel card" style={{ position: 'absolute', right: 0, top: '110%', width: 340, zIndex: 50, maxHeight: 420, overflowY: 'auto' }}>
          <div className="row" style={{ padding: '8px 12px', borderBottom: '1px solid var(--border, #eee)' }}>
            <b>Notifications</b>
            <span className="spacer" />
            {unread ? (
              <button className="btn sm ghost" type="button" onClick={markAllRead}>
                Mark all read
              </button>
            ) : null}
          </div>
          {notifs.length ? (
            notifs.map((n) => (
              <div
                key={n.id}
                className="click"
                onClick={() => openNotif(n)}
                style={{ padding: '8px 12px', borderBottom: '1px solid var(--border, #f2f2f2)', opacity: n.read ? 0.6 : 1, cursor: 'pointer' }}
              >
                <div>{n.text}</div>
                <div className="hint" style={{ fontSize: 11 }}>{fmtDateTime(n.created_at)}</div>
              </div>
            ))
          ) : (
            <div className="hint" style={{ padding: 12 }}>
              No notifications yet.
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}

function AccountMenu({ user, roleLabel, logout }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEscape(open, () => setOpen(false))

  useEffect(() => {
    if (!open) return
    function onDoc(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  return (
    <div className="who-wrap" ref={ref} style={{ position: 'relative' }}>
      <button className="who" type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="avatar">{(user?.name || '?').trim().charAt(0).toUpperCase()}</span>
        <span className="who-tx">
          <b>{user?.name}</b>
          <span>{roleLabel}</span>
        </span>
        <Icon name="chevron-down" size={14} className={'who-car' + (open ? ' up' : '')} />
      </button>
      {open ? (
        <div className="who-menu card">
          <div className="who-menu-head">
            <span className="avatar">{(user?.name || '?').trim().charAt(0).toUpperCase()}</span>
            <span className="who-tx">
              <b>{user?.name}</b>
              <span>{user?.email}</span>
            </span>
          </div>
          <button className="who-menu-item" type="button" onClick={logout}>
            <Icon name="log-out" size={15} />
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  )
}

export default function Shell({ children }) {
  const { user, roleLabel, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState({ masters: true, masters2: false, ops: true, gov: true, insights: true, admin: true })
  const [search, setSearch] = useState('')
  const [homeBadge, setHomeBadge] = useState(0)
  const [blBadge, setBlBadge] = useState(0)
  // Desktop: sidebar can shrink to an icon rail (remembered per browser).
  // Under 1024px wide it is a slide-in drawer opened from the top bar's menu button instead.
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('cf.sidebar.collapsed') === '1'
    } catch {
      return false
    }
  })
  const [drawer, setDrawer] = useState(false)
  const location = useLocation()
  useEffect(() => setDrawer(false), [location.pathname, location.search])
  useEscape(drawer, () => setDrawer(false))
  function toggleCollapsed() {
    setCollapsed((c) => {
      try {
        localStorage.setItem('cf.sidebar.collapsed', c ? '0' : '1')
      } catch {
        /* storage unavailable: still toggles for this visit */
      }
      return !c
    })
  }

  useEffect(() => {
    api.get('/notifications').then((ns) => setHomeBadge(ns.filter((n) => !n.read).length)).catch(() => {})
    if (isMgr(user?.role)) {
      api.get('/blacklist/pending').then((p) => setBlBadge((p.blacklist_events?.length || 0) + (p.exceptions?.length || 0))).catch(() => {})
    }
  }, [user?.role])

  function toggle(id) {
    setOpen((o) => ({ ...o, [id]: !o[id] }))
  }

  function onSearchKey(e) {
    if (e.key === 'Enter' && search.trim()) {
      navigate('/customers?q=' + encodeURIComponent(search.trim()))
    }
  }

  const groups = NAV.filter((g) => !g.role || (g.role === 'mgr' ? isMgr(user?.role) : isAdmin(user?.role)))
  // "Masters" (Customers/Items/Users & roles) is the group people reach for constantly, so it's
  // pinned above the scroll line along with Home - on a short browser window (toolbars + the OS
  // taskbar eating into the real viewport) it's the rest of the menu that scrolls out of view, never
  // these. That was reported happening even after tightening the spacing, on a window short enough
  // that scrolling is unavoidable - this makes sure it's always the LEAST-used groups that scroll.
  const pinnedGroup = groups.find((g) => g.id === 'masters')
  const scrollGroups = groups.filter((g) => g.id !== 'masters')

  function renderGroup(g) {
    return (
      <div key={g.id} className={'nav-group' + (open[g.id] ? ' open' : '')}>
        <button className="gh" type="button" onClick={() => toggle(g.id)}>
          {g.label}
          <Icon name="chevron-right" size={11} className="car" />
        </button>
        <div className="gi">
          {g.items
            .filter((it) => !it[3] || (it[3] === 'admin' ? isAdmin(user?.role) : it[3] === 'mgr' ? isMgr(user?.role) : true))
            .map((it) => (
              <NavLink key={it[0]} to={it[0]} title={collapsed ? it[1] : undefined} className={({ isActive }) => (isActive ? 'active' : '')}>
                <span className="ic"><Icon name={it[2]} size={16} /></span>
                <span className="lbl">{it[1]}</span>
                {it[0] === '/blacklist' && blBadge ? <span className="count hot">{blBadge > 9 ? '9+' : blBadge}</span> : null}
              </NavLink>
            ))}
        </div>
      </div>
    )
  }

  return (
    <div className={'layout' + (collapsed ? ' collapsed' : '') + (drawer ? ' drawer-open' : '')}>
      {drawer ? <div className="side-backdrop" onClick={() => setDrawer(false)} aria-hidden="true"></div> : null}
      <aside className="side" id="app-sidebar">
        <div className="brand" title={APP_NAME}>
          <img className="brand-logo" src={APP_LOGO} alt="" />
          <div className="brand-tx">
            <b>{APP_NAME}</b>
            <span>{roleLabel}</span>
          </div>
          <button type="button" className="side-collapse" onClick={toggleCollapsed} aria-expanded={!collapsed} aria-controls="app-sidebar" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            <Icon name="sidebar" size={16} />
          </button>
        </div>
        <nav className="nav">
          <NavLink to={NAV_HOME[0]} title={collapsed ? NAV_HOME[1] : undefined} className={({ isActive }) => (isActive ? 'active' : '')}>
            <span className="ic"><Icon name={NAV_HOME[2]} size={16} /></span>
            <span className="lbl">{NAV_HOME[1]}</span>
            {homeBadge ? <span className="count">{homeBadge > 9 ? '9+' : homeBadge}</span> : null}
          </NavLink>
          {pinnedGroup ? renderGroup(pinnedGroup) : null}
          <div className="nav-scroll">{scrollGroups.map(renderGroup)}</div>
        </nav>
        <button type="button" className="side-close" onClick={() => setDrawer(false)} aria-label="Close menu">
          <Icon name="x" size={16} />
        </button>
      </aside>
      <div className="main">
        <div className="top">
          <button type="button" className="menu-btn" onClick={() => setDrawer(true)} aria-label="Open menu" aria-controls="app-sidebar" aria-expanded={drawer}>
            <Icon name="menu" size={18} />
          </button>
          <input
            className="gsearch"
            placeholder="Search customers…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={onSearchKey}
          />
          <div className="grow"></div>
          <NotificationBell />
          <AccountMenu user={user} roleLabel={roleLabel} logout={logout} />
        </div>
        <div className="content">{children}</div>
      </div>
    </div>
  )
}
