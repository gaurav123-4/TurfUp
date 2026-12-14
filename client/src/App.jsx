import { useMemo, useState } from 'react'
import { ChevronDown, CloudRain, Heart, MapPin, Menu, Search, SlidersHorizontal, Star, Sun, Trophy, UserRound } from 'lucide-react'

const turfs = [
  { id: 1, name: 'Arena Eleven', sport: 'Football', address: 'Indiranagar, Bengaluru', distance: '1.2 km', price: 1200, rating: 4.9, color: 'green', image: 'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?auto=format&fit=crop&w=900&q=85' },
  { id: 2, name: 'The Courtyard', sport: 'Badminton', address: 'Koramangala, Bengaluru', distance: '2.8 km', price: 650, rating: 4.7, color: 'blue', image: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=900&q=85' },
  { id: 3, name: 'Skyline Padel', sport: 'Padel', address: 'Whitefield, Bengaluru', distance: '5.1 km', price: 950, rating: 4.8, color: 'orange', image: 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=900&q=85' },
]

const slots = ['06:00', '07:00', '08:00', '09:00', '17:00', '18:00', '19:00', '20:00']

function App() {
  const [sport, setSport] = useState('All sports')
  const [date, setDate] = useState('2026-12-15')
  const [selectedTurf, setSelectedTurf] = useState(turfs[0])
  const [selectedSlot, setSelectedSlot] = useState('18:00')
  const [menuOpen, setMenuOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [favorites, setFavorites] = useState([])

  const visibleTurfs = useMemo(() => sport === 'All sports' ? turfs : turfs.filter(turf => turf.sport === sport), [sport])

  const confirmBooking = () => {
    setNotice(`Slot held at ${selectedTurf.name} for ${selectedSlot}. Complete payment within 5 minutes.`)
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="TurfUp home"><span className="brand-mark">TU</span><span>TurfUp</span></a>
        <nav className="desktop-nav" aria-label="Primary navigation">
          <a className="active" href="#discover">Discover</a>
          <a href="#bookings">My bookings</a>
        </nav>
        <div className="nav-actions">
          <button className="location-button" type="button"><MapPin size={17} /> Bengaluru <ChevronDown size={15} /></button>
          <button className="profile-button" type="button" aria-label="Open profile"><UserRound size={19} /></button>
          <button className="menu-button" type="button" aria-label="Toggle menu" onClick={() => setMenuOpen(!menuOpen)}><Menu size={21} /></button>
        </div>
      </header>

      {menuOpen && <nav className="mobile-nav"><a href="#discover">Discover</a><a href="#bookings">My bookings</a></nav>}

      <section className="search-band" id="discover">
        <div className="hero-copy">
          <p className="eyebrow"><Trophy size={14} /> Bengaluru plays today</p>
          <h1>Find a court.<br /><em>Own the game.</em></h1>
          <p className="hero-subcopy">Book verified turfs near you in minutes. No calls, no chasing, just play.</p>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="hero-ball"><span /></div>
          <div className="live-pill"><span /> 24 venues live nearby</div>
        </div>
        <div className="search-panel">
          <label><span>Sport</span><select value={sport} onChange={event => setSport(event.target.value)}><option>All sports</option><option>Football</option><option>Badminton</option><option>Padel</option></select></label>
          <label><span>Date</span><input type="date" value={date} onChange={event => setDate(event.target.value)} /></label>
          <button className="search-button" type="button"><Search size={18} /><span>Find courts</span></button>
        </div>
      </section>

      <section className="content-grid">
        <div className="results">
          <div className="results-heading"><div><p className="eyebrow">Available near you</p><h2>{visibleTurfs.length} courts found</h2></div><button type="button"><SlidersHorizontal size={17} /> Filters</button></div>
          <div className="sport-chips" aria-label="Filter by sport">
            {['All sports', 'Football', 'Badminton', 'Padel'].map(option => <button type="button" className={sport === option ? 'active' : ''} key={option} onClick={() => setSport(option)}>{option}</button>)}
          </div>
          <div className="turf-list">
            {visibleTurfs.map(turf => (
              <article className={`turf-card ${selectedTurf.id === turf.id ? 'selected' : ''}`} key={turf.id} onClick={() => setSelectedTurf(turf)}>
                <div className={`turf-image ${turf.color}`} style={{ backgroundImage: `linear-gradient(180deg, rgba(12,25,17,.05), rgba(12,25,17,.55)), url(${turf.image})` }}>
                  <span className="sport-tag">{turf.sport}</span>
                  <button className={`favorite-button ${favorites.includes(turf.id) ? 'active' : ''}`} type="button" aria-label="Favorite turf" onClick={event => { event.stopPropagation(); setFavorites(current => current.includes(turf.id) ? current.filter(id => id !== turf.id) : [...current, turf.id]) }}><Heart size={17} fill={favorites.includes(turf.id) ? 'currentColor' : 'none'} /></button>
                  <span className="availability-label">{turf.id === 1 ? 'Popular today' : '6 slots left'}</span>
                </div>
                <div className="turf-details">
                  <div className="title-row"><div><h3>{turf.name}</h3><p><MapPin size={14} /> {turf.address}</p></div><span className="rating"><Star size={14} fill="currentColor" /> {turf.rating}</span></div>
                  <div className="turf-meta"><span>{turf.distance} away</span><span className="rain-risk"><CloudRain size={15} /> 18% rain</span></div>
                  <div className="price-row"><p><strong>₹{turf.price}</strong> / hour</p><button type="button" onClick={event => { event.stopPropagation(); setSelectedTurf(turf); document.querySelector('.booking-panel')?.scrollIntoView({ behavior: 'smooth' }) }}>View slots</button></div>
                </div>
              </article>
            ))}
          </div>
        </div>

        <aside className="booking-panel">
          <div className="booking-head"><div><p className="eyebrow">Selected court</p><h2>{selectedTurf.name}</h2></div><Sun size={21} /></div>
          <div className="weather-strip"><CloudRain size={18} /><div><strong>18% chance of rain</strong><span>Light rain possible around 7 PM</span></div></div>
          <div className="slot-header"><span>Available slots</span><strong>{date}</strong></div>
          <div className="slots">
            {slots.map(slot => <button className={selectedSlot === slot ? 'chosen' : ''} key={slot} type="button" onClick={() => setSelectedSlot(slot)}>{slot}</button>)}
          </div>
          <div className="booking-summary"><span>1 hour • {selectedSlot}</span><strong>₹{selectedTurf.price}</strong></div>
          <button className="confirm-button" type="button" onClick={confirmBooking}>Confirm & hold slot</button>
          {notice && <p className="notice" role="status">{notice}</p>}
        </aside>
      </section>
    </main>
  )
}

export default App
