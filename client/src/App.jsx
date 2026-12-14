import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, CloudRain, Heart, LogOut, MapPin, Menu, Search, SlidersHorizontal, Star, Sun, Trophy, UserRound, X } from 'lucide-react'

const fallbackTurfs = [
  { id: '1', name: 'Arena Eleven', sport: 'Football', address: 'Indiranagar, Bengaluru', distance: '1.2 km', pricePerHour: 1200, rating: 4.9, image: 'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?auto=format&fit=crop&w=900&q=85' },
  { id: '2', name: 'The Courtyard', sport: 'Badminton', address: 'Koramangala, Bengaluru', distance: '2.8 km', pricePerHour: 650, rating: 4.7, image: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=900&q=85' },
  { id: '3', name: 'Skyline Padel', sport: 'Padel', address: 'Whitefield, Bengaluru', distance: '5.1 km', pricePerHour: 950, rating: 4.8, image: 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=900&q=85' },
]

const slots = ['06:00', '07:00', '08:00', '09:00', '17:00', '18:00', '19:00', '20:00']
const apiBase = import.meta.env.VITE_API_URL || ''

function App() {
  const [turfs, setTurfs] = useState(fallbackTurfs)
  const [sport, setSport] = useState('All sports')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [selectedTurf, setSelectedTurf] = useState(fallbackTurfs[0])
  const [selectedSlot, setSelectedSlot] = useState('18:00')
  const [menuOpen, setMenuOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [favorites, setFavorites] = useState([])
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [authError, setAuthError] = useState('')
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('turfup_user') || 'null'))
  const [bookingsOpen, setBookingsOpen] = useState(false)
  const [ownerOpen, setOwnerOpen] = useState(false)
  const [bookings, setBookings] = useState([])
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [locationName, setLocationName] = useState('Bengaluru')
  const [liveSlots, setLiveSlots] = useState([])
  const [liveWeather, setLiveWeather] = useState([])

  useEffect(() => {
    fetch(`${apiBase}/api/turfs`).then(res => res.ok ? res.json() : []).then(data => {
      if (Array.isArray(data) && data.length) {
        const live = data.map(turf => ({ ...turf, id: turf._id, pricePerHour: turf.pricePerHour, rating: turf.rating || 4.8, distance: turf.distance || 'Nearby', image: turf.image || fallbackTurfs[Math.abs(turf.name.length) % fallbackTurfs.length].image }))
        setTurfs(live)
        setSelectedTurf(live[0])
      }
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (!selectedTurf?.id || selectedTurf.id.length < 12) return
    fetch(`${apiBase}/api/turfs/${selectedTurf.id}/slots?date=${date}`)
      .then(res => res.ok ? res.json() : [])
      .then(data => setLiveSlots(Array.isArray(data) ? data : []))
      .catch(() => setLiveSlots([]))
    fetch(`${apiBase}/api/turfs/${selectedTurf.id}/weather?date=${date}`)
      .then(res => res.ok ? res.json() : { hourly: [] })
      .then(data => setLiveWeather(data.hourly || []))
      .catch(() => setLiveWeather([]))
  }, [selectedTurf, date])

  const visibleTurfs = useMemo(() => sport === 'All sports' ? turfs : turfs.filter(turf => turf.sport === sport), [sport, turfs])
  const rainChance = liveWeather.reduce((maximum, hour) => Math.max(maximum, Number(hour.chance) || 0), 18)
  const token = localStorage.getItem('turfup_token')

  const apiRequest = async (path, options = {}) => {
    const response = await fetch(`${apiBase}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.error || 'Something went wrong')
    return data
  }

  const submitAuth = async event => {
    event.preventDefault()
    setAuthError('')
    const form = new FormData(event.currentTarget)
    const payload = Object.fromEntries(form.entries())
    try {
      const data = await apiRequest(`/api/auth/${authMode}`, { method: 'POST', body: JSON.stringify(payload) })
      localStorage.setItem('turfup_token', data.token)
      localStorage.setItem('turfup_user', JSON.stringify(data.user))
      setUser(data.user)
      setAuthOpen(false)
    } catch (error) {
      setAuthError(error.message)
    }
  }

  const openBookings = async () => {
    setBookingsOpen(true)
    setMenuOpen(false)
    if (!token) { setAuthOpen(true); setAuthMode('login'); return }
    try { setBookings(await apiRequest('/api/bookings/me')) } catch (error) { setNotice(error.message) }
  }

  const confirmBooking = async () => {
    if (!token) { setAuthOpen(true); setAuthMode('login'); setNotice('Sign in before confirming your slot.') ; return }
    try {
      const start = new Date(`${date}T${selectedSlot}:00`)
      const end = new Date(start); end.setHours(end.getHours() + 1)
      await apiRequest('/api/bookings', { method: 'POST', body: JSON.stringify({ turfId: selectedTurf.id, startTime: start.toISOString(), endTime: end.toISOString() }) })
      setNotice(`Booking confirmed at ${selectedTurf.name} for ${selectedSlot}.`)
    } catch (error) { setNotice(error.message) }
  }

  const cancelBooking = async id => {
    try {
      const result = await apiRequest(`/api/bookings/${id}/cancel`, { method: 'POST', body: '{}' })
      setNotice(`Booking cancelled. Refund: ₹${result.refundAmount}`)
      setBookings(await apiRequest('/api/bookings/me'))
    } catch (error) { setNotice(error.message) }
  }

  const submitTurf = async event => {
    event.preventDefault()
    setNotice('')
    const form = new FormData(event.currentTarget)
    const payload = Object.fromEntries(form.entries())
    try {
      const geocode = await apiRequest(`/api/geocode?q=${encodeURIComponent(payload.address)}`)
      await apiRequest('/api/turfs', { method: 'POST', body: JSON.stringify({ name: payload.name, sport: payload.sport, address: payload.address, lat: geocode.lat, lng: geocode.lng, pricePerHour: Number(payload.pricePerHour), openingTime: payload.openingTime, closingTime: payload.closingTime }) })
      setOwnerOpen(false)
      setNotice('Turf added successfully.')
      const data = await apiRequest('/api/turfs')
      setTurfs(data.map(turf => ({ ...turf, id: turf._id })))
    } catch (error) { setNotice(error.message) }
  }

  const logout = () => { localStorage.removeItem('turfup_token'); localStorage.removeItem('turfup_user'); setUser(null); setNotice('Signed out.') }

  const useMyLocation = () => {
    if (!navigator.geolocation) { setNotice('Location is not supported by this browser.') ; return }
    navigator.geolocation.getCurrentPosition(() => { setLocationName('Near me'); setNotice('Showing courts near your location.') }, () => setNotice('Location access was denied.'))
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="TurfUp home"><span className="brand-mark">TU</span><span>TurfUp</span></a>
        <nav className="desktop-nav" aria-label="Primary navigation"><a className="active" href="#discover">Discover</a><button type="button" onClick={openBookings}>My bookings</button></nav>
        <div className="nav-actions">
          <button className="location-button" type="button" onClick={useMyLocation}><MapPin size={17} /> {locationName} <ChevronDown size={15} /></button>
          <button className="profile-button" type="button" aria-label={user ? 'Open account menu' : 'Sign in'} onClick={() => user ? setBookingsOpen(true) : setAuthOpen(true)}>{user ? <span className="avatar-initial">{user.name[0]}</span> : <UserRound size={19} />}</button>
          <button className="menu-button" type="button" aria-label="Toggle menu" onClick={() => setMenuOpen(!menuOpen)}><Menu size={21} /></button>
        </div>
      </header>

      {menuOpen && <nav className="mobile-nav"><a href="#discover" onClick={() => setMenuOpen(false)}>Discover</a><button type="button" onClick={openBookings}>My bookings</button>{user?.role === 'owner' && <button type="button" onClick={() => setOwnerOpen(true)}>Add turf</button>}</nav>}

      <section className="search-band" id="discover">
        <div className="hero-copy"><p className="eyebrow"><Trophy size={14} /> Bengaluru plays today</p><h1>Find a court.<br /><em>Own the game.</em></h1><p className="hero-subcopy">Book verified turfs near you in minutes. No calls, no chasing, just play.</p></div>
        <div className="hero-visual" aria-hidden="true"><div className="hero-ball"><span /></div><div className="live-pill"><span /> 24 venues live nearby</div></div>
        <div className="search-panel">
          <label><span>Sport</span><select value={sport} onChange={event => setSport(event.target.value)}><option>All sports</option><option>Football</option><option>Badminton</option><option>Padel</option></select></label>
          <label><span>Date</span><input type="date" value={date} onChange={event => setDate(event.target.value)} /></label>
          <button className="search-button" type="button" onClick={() => document.querySelector('.content-grid')?.scrollIntoView({ behavior: 'smooth' })}><Search size={18} /><span>Find courts</span></button>
        </div>
      </section>

      <section className="content-grid">
        <div className="results">
          <div className="results-heading"><div><p className="eyebrow">Available near you</p><h2>{visibleTurfs.length} courts found</h2></div><button type="button" onClick={() => setFiltersOpen(!filtersOpen)}><SlidersHorizontal size={17} /> Filters</button></div>
          {filtersOpen && <div className="filter-panel"><label>Sport<select value={sport} onChange={event => setSport(event.target.value)}><option>All sports</option><option>Football</option><option>Badminton</option><option>Padel</option></select></label><label>Price<input type="range" min="500" max="1500" defaultValue="1500" /></label></div>}
          <div className="sport-chips">{['All sports', 'Football', 'Badminton', 'Padel'].map(option => <button type="button" className={sport === option ? 'active' : ''} key={option} onClick={() => setSport(option)}>{option}</button>)}</div>
          <div className="turf-list">
            {visibleTurfs.map(turf => (
              <article className={`turf-card ${selectedTurf.id === turf.id ? 'selected' : ''}`} key={turf.id} onClick={() => setSelectedTurf(turf)}>
                <div className="turf-image" style={{ backgroundImage: `linear-gradient(180deg, rgba(12,25,17,.05), rgba(12,25,17,.55)), url(${turf.image})` }}>
                  <span className="sport-tag">{turf.sport}</span><button className={`favorite-button ${favorites.includes(turf.id) ? 'active' : ''}`} type="button" aria-label="Favorite turf" onClick={event => { event.stopPropagation(); setFavorites(current => current.includes(turf.id) ? current.filter(id => id !== turf.id) : [...current, turf.id]) }}><Heart size={17} fill={favorites.includes(turf.id) ? 'currentColor' : 'none'} /></button><span className="availability-label">Slots available</span>
                </div>
                <div className="turf-details"><div className="title-row"><div><h3>{turf.name}</h3><p><MapPin size={14} /> {turf.address}</p></div><span className="rating"><Star size={14} fill="currentColor" /> {turf.rating}</span></div><div className="turf-meta"><span>{turf.distance}</span><span className="rain-risk"><CloudRain size={15} /> 18% rain</span></div><div className="price-row"><p><strong>₹{turf.pricePerHour}</strong> / hour</p><button type="button" onClick={event => { event.stopPropagation(); setSelectedTurf(turf); document.querySelector('.booking-panel')?.scrollIntoView({ behavior: 'smooth' }) }}>View slots</button></div></div>
              </article>
            ))}
          </div>
        </div>

        <aside className="booking-panel">
          <div className="booking-head"><div><p className="eyebrow">Selected court</p><h2>{selectedTurf.name}</h2></div><Sun size={21} /></div><div className="weather-strip"><CloudRain size={18} /><div><strong>{rainChance}% chance of rain</strong><span>{rainChance >= 60 ? 'High rain risk: free cancellation may apply' : 'Check forecast before play'}</span></div></div>
          <div className="slot-header"><span>Available slots</span><strong>{date}</strong></div><div className="slots">{(liveSlots.length ? liveSlots.filter(slot => !slot.booked).map(slot => new Date(slot.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })) : slots).map(slot => <button className={selectedSlot === slot ? 'chosen' : ''} key={slot} type="button" onClick={() => setSelectedSlot(slot)}>{slot}</button>)}</div>
          <div className="booking-summary"><span>1 hour • {selectedSlot}</span><strong>₹{selectedTurf.pricePerHour}</strong></div><button className="confirm-button" type="button" onClick={confirmBooking}>Confirm & hold slot</button>{notice && <p className="notice" role="status">{notice}</p>}
        </aside>
      </section>

      {authOpen && <div className="modal-backdrop" onMouseDown={() => setAuthOpen(false)}><section className="modal" onMouseDown={event => event.stopPropagation()}><button className="modal-close" type="button" onClick={() => setAuthOpen(false)}><X size={18} /></button><p className="eyebrow">{authMode === 'login' ? 'Welcome back' : 'Create account'}</p><h2>{authMode === 'login' ? 'Sign in to TurfUp' : 'Join TurfUp'}</h2>{authMode === 'register' && <label>Name<input name="name" required /></label>}<form onSubmit={submitAuth}><label>Email<input name="email" type="email" required /></label><label>Password<input name="password" type="password" minLength="6" required /></label>{authMode === 'register' && <label>Account type<select name="role"><option value="user">Player</option><option value="owner">Turf owner</option></select></label>}<button className="modal-submit" type="submit">{authMode === 'login' ? 'Sign in' : 'Create account'}</button></form>{authError && <p className="form-error">{authError}</p>}<button className="text-button" type="button" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>{authMode === 'login' ? 'New here? Create account' : 'Already have an account? Sign in'}</button></section></div>}

      {bookingsOpen && <div className="modal-backdrop" onMouseDown={() => setBookingsOpen(false)}><section className="modal wide-modal" onMouseDown={event => event.stopPropagation()}><button className="modal-close" type="button" onClick={() => setBookingsOpen(false)}><X size={18} /></button><p className="eyebrow">Your schedule</p><h2>My bookings</h2>{!token ? <p>Sign in to view and manage your bookings.</p> : bookings.length ? bookings.map(booking => <article className="booking-row" key={booking._id}><div><strong>{booking.turf?.name || 'Turf booking'}</strong><span>{new Date(booking.startTime).toLocaleString()}</span></div><button type="button" disabled={booking.status === 'cancelled'} onClick={() => cancelBooking(booking._id)}>{booking.status === 'cancelled' ? 'Cancelled' : 'Cancel'}</button></article>) : <p>No bookings yet.</p>}<div className="modal-actions">{user?.role === 'owner' && <button type="button" onClick={() => { setBookingsOpen(false); setOwnerOpen(true) }}>Add turf</button>}{user && <button type="button" onClick={logout}><LogOut size={16} /> Sign out</button>}</div></section></div>}

      {ownerOpen && <div className="modal-backdrop" onMouseDown={() => setOwnerOpen(false)}><section className="modal" onMouseDown={event => event.stopPropagation()}><button className="modal-close" type="button" onClick={() => setOwnerOpen(false)}><X size={18} /></button><p className="eyebrow">Owner dashboard</p><h2>Add a turf</h2>{user?.role !== 'owner' ? <p>Sign in with a turf-owner account to add venues.</p> : <form onSubmit={submitTurf}><label>Turf name<input name="name" required /></label><label>Sport<select name="sport"><option>Football</option><option>Badminton</option><option>Padel</option></select></label><label>Address<input name="address" required /></label><label>Price per hour<input name="pricePerHour" type="number" min="1" required /></label><div className="form-grid"><label>Opens<input name="openingTime" type="time" defaultValue="06:00" /></label><label>Closes<input name="closingTime" type="time" defaultValue="23:00" /></label></div><button className="modal-submit" type="submit">Add turf</button></form>}</section></div>}
    </main>
  )
}

export default App
