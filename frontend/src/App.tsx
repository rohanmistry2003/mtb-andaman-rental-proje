import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowDown, ArrowRight, Bike as BikeIcon, CalendarDays, Check, ChevronDown, Clock3, Compass, MapPin, Menu, Mountain, ShieldCheck, X } from 'lucide-react'
import { Link as RouterLink, Route as RouterRoute, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { assetUrl, request, uploadImage, WHATSAPP, type Bike, type Booking, type ContactMessage, type GalleryImage, type Review, type Route as RentalRoute } from './api'
const heroImage = 'https://images.unsplash.com/photo-1544191696-15693072a8c7?auto=format&fit=crop&w=2200&q=88'
const photo = {
  coast: 'https://images.unsplash.com/photo-1471506480208-91b3a4cc78be?auto=format&fit=crop&w=1200&q=85',
  rider: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1200&q=85',
  bicycle: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=1200&q=85',
}
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
const money = (amount: number | null) => amount == null ? 'Price to be announced' : `₹${amount.toLocaleString('en-IN')}`
const contactEmail = import.meta.env.VITE_CONTACT_EMAIL || ''

function Link({ to, navigate, className = '', children, onClick }: { to: string; navigate: (to: string) => void; className?: string; children: ReactNode; onClick?: () => void }) {
  return <RouterLink to={to} className={className} onClick={() => { onClick?.(); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>{children}</RouterLink>
}

function App() {
  const location = useLocation()
  const routerNavigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const navigate = (to: string) => routerNavigate(to)
  const [bikes, setBikes] = useState<Bike[]>([])
  const [routes, setRoutes] = useState<RentalRoute[]>([])
  const [loadError, setLoadError] = useState('')
  const [mobileMenu, setMobileMenu] = useState(false)

  useEffect(() => {
    Promise.allSettled([request<Bike[]>('/api/bikes'), request<RentalRoute[]>('/api/routes')])
      .then(([bikeResult, routeResult]) => {
        if (bikeResult.status === 'fulfilled') setBikes(bikeResult.value)
        else setLoadError('Bike information is temporarily unavailable.')
        if (routeResult.status === 'fulfilled') setRoutes(routeResult.value)
        else setLoadError('Route information is temporarily unavailable.')
      })
  }, [])

  const activeBikes = bikes.filter(bike => bike.active)
  const page = location.pathname.replace(/\/$/, '') || '/'
  const closeMenu = () => setMobileMenu(false)

  return <div className="site-shell">
    <header className="site-header sticky top-0 z-30 text-white">
      <div className="container flex items-center justify-between py-3">
        <Link to="/" navigate={navigate} className="brand"><span className="brand-mark"><BikeIcon size={23} /></span><span><b>ISLAND RIDE</b><small>ANDAMAN · MTB RENTALS</small></span></Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {navItems.map(([label, path]) => <Link key={path} to={path} navigate={navigate} className={page === path ? 'nav-link active' : 'nav-link'}>{label}</Link>)}
          <Link to="/booking" navigate={navigate} className="btn btn-primary">Book a ride <ArrowRight size={16} /></Link>
        </nav>
        <button className="menu-toggle" onClick={() => setMobileMenu(!mobileMenu)} aria-label={mobileMenu ? 'Close navigation' : 'Open navigation'} aria-expanded={mobileMenu}>{mobileMenu ? <X /> : <Menu />}</button>
      </div>
      {mobileMenu && <nav className="mobile-nav" aria-label="Mobile navigation">{navItems.map(([label, path]) => <Link key={path} to={path} navigate={navigate} onClick={closeMenu} className="mobile-link">{label}</Link>)}<Link to="/booking" navigate={navigate} className="btn btn-primary" onClick={closeMenu}>Book a ride <ArrowRight size={16} /></Link></nav>}
    </header>

    <main><AnimatePresence mode="wait" initial={false}><motion.div key={page} initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduceMotion ? 0 : -5 }} transition={{ duration: reduceMotion ? 0 : 0.2 }}><Routes>
      <RouterRoute path="/" element={<HomePage bikes={activeBikes} routes={routes} navigate={navigate} error={loadError} />} />
      <RouterRoute path="/about" element={<AboutPage navigate={navigate} />} />
      <RouterRoute path="/bikes" element={<BikesPage bikes={activeBikes} navigate={navigate} />} />
      <RouterRoute path="/bikes/:id" element={<BikeDetailPage bikes={bikes} navigate={navigate} />} />
      <RouterRoute path="/routes" element={<RoutesPage routes={routes} navigate={navigate} />} />
      <RouterRoute path="/routes/:id" element={<RouteDetailPage routes={routes} navigate={navigate} />} />
      <RouterRoute path="/pricing" element={<PricingPage bikes={bikes} navigate={navigate} />} />
      <RouterRoute path="/booking" element={<BookingPage bikes={activeBikes} />} />
      <RouterRoute path="/booking/confirmation" element={<MyBookingsPage />} />
      <RouterRoute path="/my-bookings" element={<MyBookingsPage />} />
      <RouterRoute path="/gallery" element={<GalleryPage />} />
      <RouterRoute path="/reviews" element={<ReviewsPage />} />
      <RouterRoute path="/faq" element={<FaqPage />} />
      <RouterRoute path="/contact" element={<ContactPage />} />
      <RouterRoute path="/privacy-policy" element={<LegalPage kind="privacy" />} />
      <RouterRoute path="/terms" element={<LegalPage kind="terms" />} />
      <RouterRoute path="/admin" element={<AdminPage />} />
      <RouterRoute path="/admin/login" element={<AdminPage />} />
      <RouterRoute path="*" element={<NotFoundPage navigate={navigate} />} />
    </Routes></motion.div></AnimatePresence></main>
    <Footer navigate={navigate} />
  </div>
}

const navItems: [string, string][] = [['Bikes', '/bikes'], ['Routes', '/routes'], ['Pricing', '/pricing'], ['Gallery', '/gallery'], ['Reviews', '/reviews'], ['FAQ', '/faq'], ['About', '/about'], ['Contact', '/contact']]

function HomePage({ bikes, routes, navigate, error }: { bikes: Bike[]; routes: RentalRoute[]; navigate: (to: string) => void; error: string }) {
  return <>
    <section className="home-hero" style={{ backgroundImage: `linear-gradient(90deg,rgba(8,30,23,.88),rgba(8,30,23,.16)),url(${heroImage})` }}>
      <div className="container hero-content"><div className="eyebrow"><i /> Your island. Your own pace.</div><h1>Explore Andaman<br /><em>on two wheels.</em></h1><p>Discover the islands, explore hidden roads and experience freedom on an MTB.</p><div className="hero-actions"><Link to="/bikes" navigate={navigate} className="btn btn-primary">Explore bikes <ArrowRight size={17} /></Link><Link to="/booking" navigate={navigate} className="btn btn-glass">Book your ride</Link></div><div className="hero-facts"><span><BikeIcon /> {bikes.length || 'A small'} bike fleet</span><span><MapPin /> Andaman, India</span><span><ShieldCheck /> Simple, personal service</span></div></div>
      <Link to="/about" navigate={navigate} className="hero-caption"><Compass size={18} /> Slow down. Look around. <ArrowDown size={16} /></Link>
      <div className="hero-index">01 <span /> 04</div>
    </section>

    <section className="intro-section"><div className="container intro-grid"><div><div className="eyebrow dark-eyebrow">A better kind of island day</div><h2>Let the island<br />set the pace.</h2></div><div className="intro-copy"><p>Skip the rush and discover Andaman from the saddle. Our bikes make it easy to enjoy the journey, take a turn down a quiet road and stop whenever the view asks you to.</p><Link to="/about" navigate={navigate} className="text-link">Get to know Island Ride <ArrowRight size={16} /></Link></div></div></section>

    <section className="feature-section"><div className="container"><SectionHeading eyebrow="Start with a good ride" title="Choose your way to explore" action={<Link to="/bikes" navigate={navigate} className="text-link">View all bikes <ArrowRight size={16} /></Link>} />
      {error && <p className="notice">Rental information is loading from the server. {error}</p>}
      <div className="bike-grid">{bikes.slice(0, 2).map((bike, index) => <BikeCard key={bike.id} bike={bike} index={index} navigate={navigate} />)}{bikes.length === 0 && <div className="empty-card"><BikeIcon /><h3>Fleet details coming soon</h3><p>Contact us and we’ll help you plan your ride.</p><Link to="/contact" navigate={navigate} className="text-link">Ask about a bike <ArrowRight size={16} /></Link></div>}</div>
    </div></section>

    <section className="route-feature"><div className="route-image" style={{ backgroundImage: `url(${photo.coast})` }}><span className="image-label"><MapPin size={15} /> ANDAMAN ISLANDS</span></div><div className="route-feature-copy"><div className="eyebrow dark-eyebrow">Go a little further</div><h2>Take the long way.<br />Find your own view.</h2><p>See route ideas, local notes and the practical details you need to plan a relaxed ride.</p>{routes[0] && <div className="route-preview"><b>{routes[0].start_location} <span>→</span> {routes[0].end_location}</b><small>{routes[0].distance_note} · {routes[0].duration_note}</small></div>}<Link to="/routes" navigate={navigate} className="btn btn-dark">Discover the routes <ArrowRight size={16} /></Link><small className="route-disclaimer">Route conditions and details should be confirmed locally before riding.</small></div></section>

    <section className="promise-strip"><div className="container promise-grid"><FeatureItem icon={<CalendarDays />} title="Easy booking" copy="Choose your bike and request a time online." /><FeatureItem icon={<ShieldCheck />} title="Well cared for" copy="Fleet details and availability are managed by our team." /><FeatureItem icon={<Compass />} title="Local experience" copy="Explore at your pace and check route conditions locally." /><FeatureItem icon={<Check />} title="Clear pricing" copy="Configured rates are shown before you request." /></div></section>
    <section className="how-section"><div className="container"><SectionHeading eyebrow="From booking to back roads" title="Four simple steps" action={<Link to="/faq" navigate={navigate} className="text-link">Read common questions <ArrowRight size={15} /></Link>} /><div className="how-grid">{[['01','Choose your bike','Compare the current fleet and pick your ride.'],['02','Pick a time','Choose your preferred date, pickup time and duration.'],['03','Request a booking','We’ll check availability and confirm with you.'],['04','Enjoy the ride','Collect your bike and explore responsibly.']].map(([step,title,copy])=><article className="how-card" key={step}><span>{step}</span><h3>{title}</h3><p>{copy}</p></article>)}</div></div></section>
    <section className="home-gallery"><div className="container"><SectionHeading eyebrow="Island views" title="A glimpse of the ride" action={<Link to="/gallery" navigate={navigate} className="text-link">Open gallery <ArrowRight size={15} /></Link>} /><div className="home-gallery-grid">{[photo.coast, photo.rider, photo.bicycle].map((src,index)=><Link key={src} to="/gallery" navigate={navigate} className="home-gallery-image"><img src={src} alt={`Cycling and island inspiration ${index + 1}`} loading="lazy" /></Link>)}</div><p className="route-disclaimer">Sample imagery. Replace with your own business and route photographs before launch.</p></div></section>
    <section className="home-review"><div className="container"><div className="eyebrow dark-eyebrow">Guest notes</div><h2>Stories from the ride.</h2><p>Reviews are published after moderation. Be the first to share feedback after your ride.</p><Link to="/reviews" navigate={navigate} className="text-link">Read or leave a review <ArrowRight size={15} /></Link></div></section>
    <section className="home-faq"><div className="container"><SectionHeading eyebrow="Before you set out" title="Good to know" action={<Link to="/faq" navigate={navigate} className="text-link">All FAQs <ArrowRight size={15} /></Link>} /><div className="faq-list"><details><summary>When is my ride confirmed?</summary><p>When the rental team has checked availability and approved your request.</p></details><details><summary>Are route details verified?</summary><p>Distance, duration and local road information are marked for verification. Check conditions before you ride.</p></details></div></div></section>
    <HomeContact navigate={navigate} />
    <BookingBanner navigate={navigate} />
  </>
}

function BikesPage({ bikes, navigate }: { bikes: Bike[]; navigate: (to: string) => void }) {
  const [query, setQuery] = useState('')
  const shown = bikes.filter(bike => `${bike.name} ${bike.model} ${bike.description}`.toLowerCase().includes(query.toLowerCase()))
  return <><PageHero eyebrow="The fleet" title="Find your ride." copy="Browse the current fleet and choose a bike that fits the kind of day you have in mind." image={photo.rider} /><section className="page-section"><div className="container"><div className="list-toolbar"><p>{shown.length} {shown.length === 1 ? 'bike' : 'bikes'} in the fleet</p><label className="search-field"><span className="sr-only">Search bikes</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search bikes" /><span>⌕</span></label></div><div className="bike-grid">{shown.map((bike, index) => <BikeCard key={bike.id} bike={bike} index={index} navigate={navigate} />)}</div>{shown.length === 0 && <div className="empty-card"><h3>No bikes match that search</h3><p>Try a different name or model.</p></div>}</div></section><BookingBanner navigate={navigate} /></>
}

function BikeCard({ bike, index, navigate }: { bike: Bike; index: number; navigate: (to: string) => void }) {
  return <article className="fleet-card"><div className="fleet-image"><img src={assetUrl(bike.image_url || photo.bicycle)} alt={bike.name} loading="lazy" /><span className={bike.active ? 'availability available' : 'availability unavailable'}><i />{bike.active ? 'Available to request' : 'Currently unavailable'}</span></div><div className="fleet-copy"><div className="fleet-kicker">ISLAND RIDE · 0{index + 1}</div><h3>{bike.name}</h3><p className="bike-model">{bike.model}{bike.gears ? ` · ${bike.gears}` : ''}</p><p className="bike-description">{bike.description}</p><div className="fleet-bottom"><div><strong>{money(bike.hourly_rate)}</strong><small>per hour</small></div><div className="fleet-actions"><Link to={`/bikes/${bike.id}`} navigate={navigate} className="text-link">Details</Link><Link to={`/booking?bike=${bike.id}`} navigate={navigate} className="btn btn-dark" aria-label={`Request ${bike.name}`}>Book this bike <ArrowRight size={15} /></Link></div></div></div></article>
}

function BikeDetailPage({ bikes, navigate }: { bikes: Bike[]; navigate: (to: string) => void }) {
  const { id } = useParams()
  const bike = bikes.find(item => item.id === Number(id))
  if (!bike) return <NotFoundPage navigate={navigate} title="Bike not found" copy="This bike may be unavailable or its listing has changed." />
  const features = bike.features.split(/\n|,/).map(item => item.trim()).filter(Boolean)
  return <><PageHero eyebrow="Bike details" title={bike.name} copy={bike.description} image={assetUrl(bike.image_url || photo.bicycle)} /><section className="page-section"><div className="container detail-layout"><div><img className="detail-image" src={assetUrl(bike.image_url || photo.bicycle)} alt={bike.name} /><div className="detail-spec-grid"><Spec label="Model" value={bike.model} /><Spec label="Gears" value={bike.gears || 'To be confirmed'} /><Spec label="Frame" value={bike.frame_size || 'To be confirmed'} /><Spec label="Wheel size" value={bike.wheel_size || 'To be confirmed'} /></div></div><aside className="detail-aside"><div className="availability available"><i />{bike.active ? 'Available to request' : 'Currently unavailable'}</div><h2>{bike.name}</h2><p>{bike.description}</p><h3>Features</h3>{features.length ? <ul>{features.map((feature,index)=><li key={index}>{feature}</li>)}</ul> : <p>Bike features will be updated after specifications are confirmed.</p>}<div className="detail-price"><span>Hourly rental</span><b>{money(bike.hourly_rate)}</b></div><Link to={`/booking?bike=${bike.id}`} navigate={navigate} className="btn btn-dark">Book this bike <ArrowRight size={16} /></Link><p className="route-disclaimer">Rates, availability and deposit are confirmed by the rental team.</p></aside></div></section></>
}

function RoutesPage({ routes, navigate }: { routes: RentalRoute[]; navigate: (to: string) => void }) {
  return <><PageHero eyebrow="Explore by bike" title="Make the journey yours." copy="A good ride starts with a little curiosity. Browse route ideas and confirm local conditions before heading out." image={photo.coast} /><section className="page-section"><div className="container">{routes.length ? <div className="route-list">{routes.map((route, index) => <article className="route-card" key={route.id}><div className="route-card-number">0{index + 1}</div><div className="route-card-main"><span className="fleet-kicker">{route.title || 'ROUTE IDEA'}</span><h2>{route.start_location} <span>→</span> {route.end_location}</h2><p>{route.description}</p><div className="route-meta"><span><MapPin />{route.distance_note || 'Distance to verify'}</span><span><Clock3 />{route.duration_note || 'Ride time to verify'}</span></div></div><div className="route-card-actions"><Link to={`/routes/${route.id}`} navigate={navigate} className="text-link">Route details</Link><a className="btn btn-outline" href={route.map_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${route.start_location} ${route.end_location} Andaman`)}`} target="_blank" rel="noreferrer">Open map <ArrowRight size={15} /></a></div></article>)}</div> : <div className="empty-card"><Compass /><h3>Route notes are being prepared</h3><p>Local route details will appear here once verified.</p></div>}<p className="route-disclaimer page-disclaimer">Route conditions can change. Check access, weather and road safety with a local contact before setting out.</p></div></section><BookingBanner navigate={navigate} /></>
}

function RouteDetailPage({ routes, navigate }: { routes: RentalRoute[]; navigate: (to: string) => void }) {
  const { id } = useParams()
  const route = routes.find(item => item.id === Number(id))
  if (!route) return <NotFoundPage navigate={navigate} title="Route not found" copy="This route may be unavailable or its listing has changed." />
  const image = assetUrl(route.photo_url || photo.coast)
  return <><PageHero eyebrow="Route details" title={route.title} copy={route.description} image={image} /><section className="page-section"><div className="container"><img className="detail-image route-detail-image" src={image} alt={`${route.start_location} to ${route.end_location}`} /><div className="route-detail-heading"><div><div className="eyebrow dark-eyebrow">The ride</div><h2>{route.start_location} <span>→</span> {route.end_location}</h2></div>{route.map_url && <a className="btn btn-outline" href={route.map_url} target="_blank" rel="noreferrer">Open map <ArrowRight size={15} /></a>}</div><div className="route-detail-grid"><Spec label="Distance" value={route.distance_note} /><Spec label="Estimated duration" value={route.duration_note} /><Spec label="Difficulty" value={route.difficulty} /><Spec label="Road conditions" value={route.road_condition} /><Spec label="Terrain" value={route.terrain} /><Spec label="Best time to ride" value={route.best_time} /></div><div className="notice">Distance, duration, difficulty, terrain and conditions must be confirmed locally before riding.</div><div className="route-safety"><ShieldCheck /><div><b>Safety note</b><p>{route.safety_note}</p></div></div><Link to="/booking" navigate={navigate} className="btn btn-dark">Find a bike for your ride <ArrowRight size={15} /></Link></div></section></>
}

function PricingPage({ bikes, navigate }: { bikes: Bike[]; navigate: (to: string) => void }) {
  const bike = bikes.find(item => item.active) || bikes[0]
  const options: [string, string, keyof Bike][] = [['01', 'Hourly ride', 'hourly_rate'], ['02', 'Half day', 'half_day_rate'], ['03', 'Full day', 'full_day_rate']]
  return <><PageHero eyebrow="Clear, simple rental" title="Time well spent." copy="Choose the rental duration that works for your plans. Your request is confirmed by our team before it becomes a reservation." image={photo.bicycle} /><section className="page-section pricing-page"><div className="container"><div className="price-grid">{options.map(([number, label, key]) => <article className="price-option" key={key}><span>{number} / RENTAL</span><h2>{label}</h2><p>{key === 'hourly_rate' ? 'A quick spin or a relaxed afternoon.' : key === 'half_day_rate' ? 'More time to take the scenic route.' : 'Make a whole day of exploring.'}</p><strong>{bike ? money(bike[key] as number | null) : 'Rates on request'}</strong><small>{bike ? `Indicative rate for ${bike.name}` : 'Select a bike to see its rates'}</small></article>)}</div><div className="pricing-note"><ShieldCheck /><p>Rates are displayed per bicycle. Any deposit and final total will be confirmed by the team when your booking is reviewed.</p></div><h2 className="section-subtitle">A few helpful details</h2><div className="faq-list"><details><summary>When is my booking confirmed?</summary><p>Your online request is pending until the rental team checks availability and confirms it with you.</p></details><details><summary>How do I choose a rental duration?</summary><p>Pick the option that best fits your plans. The booking form shows the estimated rental total when a rate is available.</p></details><details><summary>Is a security deposit required?</summary><p>Deposit details vary by bicycle and are confirmed with you before approval.</p></details></div><Link to="/booking" navigate={navigate} className="btn btn-dark">Request a booking <ArrowRight size={16} /></Link></div></section></>
}

function AboutPage({ navigate }: { navigate: (to: string) => void }) {
  return <><PageHero eyebrow="A little more island" title="Good rides. Good people." copy="Island Ride is here to make exploring Andaman by bicycle feel straightforward, personal and a little more memorable." image={photo.rider} /><section className="page-section"><div className="container story-grid"><img src={photo.coast} alt="A quiet road through a tropical island landscape" loading="lazy" /><div><div className="eyebrow dark-eyebrow">Our approach</div><h2>More than getting from A to B.</h2><p>We believe the best way to experience a place is to leave room for the unexpected. A bicycle makes it easier to pause, take a quieter road and notice the details along the way.</p><p>We’re building a thoughtful local rental service with clear rates, personal support and practical information to help you plan with confidence.</p><Link to="/bikes" navigate={navigate} className="btn btn-dark">Meet the fleet <ArrowRight size={16} /></Link></div></div></section><section className="promise-strip"><div className="container promise-grid"><FeatureItem icon={<Compass />} title="Explore with care" copy="Respect local communities and the places you visit." /><FeatureItem icon={<Check />} title="Keep it simple" copy="Clear choices and an easy way to request a ride." /><FeatureItem icon={<Mountain />} title="Take your time" copy="The best island memories rarely need a hurry." /></div></section><BookingBanner navigate={navigate} /></>
}

function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' })
  const [feedback, setFeedback] = useState('')
  const [busy, setBusy] = useState(false)
  const whatsappMessage = 'Hello! I would like to know more about MTB bicycle rentals in Andaman.'
  const whatsapp = WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(whatsappMessage)}` : ''
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setFeedback('')
    try {
      const result = await request<{ message: string }>('/api/contact', { method: 'POST', body: JSON.stringify(form) })
      setFeedback(result.message); setForm({ name: '', email: '', phone: '', message: '' })
    } catch (error) { setFeedback(error instanceof Error ? error.message : 'Could not send your message.') }
    finally { setBusy(false) }
  }
  return <><PageHero eyebrow="We’re happy to help" title="Let’s plan your ride." copy="Questions about availability, rental durations or route planning? Get in touch with the team." image={photo.coast} /><section className="page-section"><div className="container contact-grid"><div><div className="eyebrow dark-eyebrow">Get in touch</div><h2>Talk to a real person.</h2><p>Send us your questions before you ride. We’ll help you understand the bikes, booking process and what to plan for.</p><div className="contact-actions">{whatsapp ? <a className="btn btn-dark" href={whatsapp} target="_blank" rel="noreferrer">Chat on WhatsApp <ArrowRight size={16} /></a> : <p className="contact-note">WhatsApp contact will be available when the business number is configured.</p>}{contactEmail && <a className="text-link" href={`mailto:${contactEmail}`}>Email the rental team</a>}</div><form className="contact-form" onSubmit={submit}><h3>Send the team a message</h3><label>Your name<input className="field" required minLength={2} maxLength={100} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></label><label>Email address<input className="field" type="email" required value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} /></label><label>Mobile number <span className="optional">Optional</span><input className="field" type="tel" value={form.phone} onChange={event => setForm({ ...form, phone: event.target.value })} /></label><label>Your message<textarea className="field" rows={4} required minLength={10} maxLength={3000} value={form.message} onChange={event => setForm({ ...form, message: event.target.value })} /></label><button className="btn btn-dark" disabled={busy}>{busy ? 'Sending…' : 'Send message'} <ArrowRight size={15} /></button>{feedback && <p className="form-message" role="status">{feedback}</p>}</form></div><div className="contact-info"><span className="contact-icon"><MapPin /></span><h3>Island Ride</h3><p>Andaman & Nicobar Islands<br />India</p><div className="contact-rule" /><h4>Before you head out</h4><ul><li>Check local weather and route access.</li><li>Bring water and sun protection.</li><li>Wear a properly fitted helmet.</li><li>Follow local road rules and ride considerately.</li></ul></div></div></section></>
}

function MyBookingsPage() {
  const [reference, setReference] = useState('')
  const [accessCode, setAccessCode] = useState('')
  const [booking, setBooking] = useState<Booking | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const lookup = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage(''); setBooking(null)
    try { setBooking(await request<Booking>('/api/bookings/lookup', { method: 'POST', body: JSON.stringify({ reference, lookup_token: accessCode }) })) }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Could not find this booking.') }
    finally { setBusy(false) }
  }
  const cancel = async () => {
    if (!booking || !window.confirm('Cancel this booking request?')) return
    setBusy(true)
    try { setBooking(await request<Booking>(`/api/bookings/${booking.reference}/cancel`, { method: 'POST', body: JSON.stringify({ reference: booking.reference, lookup_token: accessCode }) })); setMessage('Booking cancelled.') }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Could not cancel this booking.') }
    finally { setBusy(false) }
  }
  return <><PageHero eyebrow="Private booking lookup" title="Your ride details." copy="Use the reference and private access code from your booking confirmation. No account is needed." image={photo.rider} /><section className="page-section booking-section"><div className="container customer-lookup-layout"><form className="lookup-form" onSubmit={lookup}><h2>Find your booking</h2><p>Your access code is private. It is only shown once after you submit a booking request.</p><label>Booking reference<input className="field" required minLength={8} autoComplete="off" value={reference} onChange={event => setReference(event.target.value.toUpperCase())} placeholder="MTB-XXXXXXXX" /></label><label>Private access code<input className="field" required minLength={32} autoComplete="off" value={accessCode} onChange={event => setAccessCode(event.target.value)} /></label><button className="btn btn-dark" disabled={busy}>{busy ? 'Looking up…' : 'View booking'} <ArrowRight size={15} /></button>{message && <p className="form-message" role="status">{message}</p>}</form>{booking && <article className="booking-result"><div className="result-top"><div><small>REFERENCE</small><h2>{booking.reference}</h2></div><span className={`status-pill ${booking.status}`}>{booking.status}</span></div><div className="result-grid"><Spec label="Pickup" value={new Date(booking.start_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} /><Spec label="Duration" value={`${booking.duration_hours} hours`} /><Spec label="Rental estimate" value={money(booking.quoted_price)} /><Spec label="Booking status" value={booking.status === 'pending' ? 'Awaiting team approval' : booking.status} /></div>{booking.customer_message && <p className="customer-message">Your note: {booking.customer_message}</p>}{booking.status === 'pending' || booking.status === 'approved' ? <button className="btn btn-outline" disabled={busy} onClick={cancel}>Cancel booking request</button> : null}<p className="route-disclaimer">A booking is confirmed only after the rental team approves it. Contact us if you need help.</p></article>}</div></section></>
}

function GalleryPage() {
  const [images, setImages] = useState<GalleryImage[]>([])
  const [category, setCategory] = useState('All')
  const [selected, setSelected] = useState<GalleryImage | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { request<GalleryImage[]>('/api/gallery').then(setImages).catch(error => setError(error instanceof Error ? error.message : 'Gallery is unavailable.')) }, [])
  const categories = ['All', 'Mountain Bikes', 'Cycling Adventures', 'Island Landscapes', 'Routes', 'Customer Experiences', ...images.map(image => image.category).filter(category => !['Mountain Bikes', 'Cycling Adventures', 'Island Landscapes', 'Routes', 'Customer Experiences'].includes(category))]
  const shown = images.filter(image => category === 'All' || image.category === category)
  useEffect(() => {
    if (!selected) return
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setSelected(null) }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [selected])
  return <><PageHero eyebrow="Island imagery" title="Scenes from the ride." copy="A growing collection of the bikes, routes and landscapes that make an island day memorable." image={photo.coast} /><section className="page-section"><div className="container"><div className="gallery-filters">{categories.map(item => <button className={category === item ? 'filter-chip selected' : 'filter-chip'} key={item} onClick={() => setCategory(item)}>{item}</button>)}</div>{error && <p className="notice">{error}</p>}{shown.length ? <div className="gallery-grid">{shown.map(image => <button key={image.id} className="gallery-tile" onClick={() => setSelected(image)} aria-label={`View ${image.alt_text}`}><img src={assetUrl(image.image_url)} alt={image.alt_text} loading="lazy" /><span>{image.category}</span></button>)}</div> : <div className="empty-card"><Compass /><h2>Gallery is being prepared</h2><p>Verified Island Ride photography will be added here.</p></div>}</div></section>{selected && <div className="lightbox" role="dialog" aria-modal="true" aria-label="Gallery image" onClick={event => { if (event.target === event.currentTarget) setSelected(null) }}><button className="lightbox-close" onClick={() => setSelected(null)} aria-label="Close image"><X /></button><img src={assetUrl(selected.image_url)} alt={selected.alt_text} /><p>{selected.alt_text}</p></div>}</>
}

function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([])
  const [form, setForm] = useState({ customer_name: '', rating: 5, comment: '' })
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const loadReviews = () => request<Review[]>('/api/reviews').then(setReviews).catch(() => setMessage('Published reviews are temporarily unavailable.'))
  useEffect(() => { void loadReviews() }, [])
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage('')
    try { const result = await request<{ message: string }>('/api/reviews', { method: 'POST', body: JSON.stringify(form) }); setMessage(result.message); setForm({ customer_name: '', rating: 5, comment: '' }) }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Could not submit your review.') }
    finally { setBusy(false) }
  }
  return <><PageHero eyebrow="Real guest feedback" title="Notes from the journey." copy="Reviews are shown only after a real guest submits them and the team approves publication." image={photo.rider} /><section className="page-section"><div className="container review-layout"><div><h2>Published reviews</h2>{reviews.length ? <div className="review-list">{reviews.map(review => <article className="review-card" key={review.id}><div className="review-stars" aria-label={`${review.rating} out of 5 stars`}>{'★'.repeat(review.rating)}<span>{'★'.repeat(5 - review.rating)}</span></div><p>{review.comment}</p><small>{review.customer_name} · {new Date(review.created_at).toLocaleDateString()}</small></article>)}</div> : <div className="empty-card"><h3>No published reviews yet</h3><p>We don’t display example or unverified testimonials.</p></div>}</div><form className="review-form" onSubmit={submit}><h2>Share your experience</h2><p>Your review will be checked by the team before it appears publicly.</p><label>Your name<input className="field" required minLength={2} maxLength={100} value={form.customer_name} onChange={event => setForm({ ...form, customer_name: event.target.value })} /></label><label>Rating<select className="field" value={form.rating} onChange={event => setForm({ ...form, rating: Number(event.target.value) })}>{[5,4,3,2,1].map(stars => <option key={stars} value={stars}>{stars} star{stars > 1 ? 's' : ''}</option>)}</select></label><label>Your review<textarea className="field" required minLength={10} maxLength={2000} rows={5} value={form.comment} onChange={event => setForm({ ...form, comment: event.target.value })} /></label><button className="btn btn-dark" disabled={busy}>{busy ? 'Submitting…' : 'Submit for review'}</button>{message && <p className="form-message" role="status">{message}</p>}</form></div></section></>
}

function FaqPage() {
  const navigate = useNavigate()
  const questions = [['When is my booking confirmed?', 'Your request stays pending until the rental team checks availability and approves it.'], ['How do I check my booking?', 'Use My Bookings with the reference and private access code shown after you submit your request.'], ['What if I need to change my pickup time?', 'Contact the team using the contact page and include your booking reference.'], ['Are route distances and times verified?', 'Not yet. Route distance, duration, difficulty and surface details are marked for local verification.'], ['Are prices already configured?', 'Prices appear only after the owner sets rental rates in the admin dashboard.'], ['What should I bring?', 'Bring water and sun protection, wear a correctly fitted helmet and follow local road guidance.']]
  return <><PageHero eyebrow="Useful details" title="A few common questions." copy="Clear answers to help you plan your ride and understand how requests are handled." image={photo.coast} /><section className="page-section"><div className="container faq-page"><div className="faq-list">{questions.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div><div className="faq-contact"><h2>Need a hand?</h2><p>Our team can help with bike choices and booking requests.</p><Link to="/contact" navigate={navigate} className="btn btn-dark">Contact us <ArrowRight size={15} /></Link></div></div></section></>
}

function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const privacy = kind === 'privacy'
  return <><PageHero eyebrow="Island Ride" title={privacy ? 'Privacy policy.' : 'Rental terms.'} copy={privacy ? 'How booking information is handled.' : 'Important information about rental requests.'} image={photo.rider} /><section className="page-section"><article className="container legal-copy"><div className="notice">Template content: review and replace it with your final business policy before accepting customers.</div>{privacy ? <><h2>Information we collect</h2><p>When you request a rental, the site collects the name, phone number, optional email, pickup details and any note you provide. Booking lookup uses a private access code shown once after submission.</p><h2>How information is used</h2><p>Information is used to review and manage the booking request and contact the customer about that request. Booking details are visible to authorized rental administrators.</p><h2>Retention and contact</h2><p>Retention periods, data hosting location, service provider details and privacy contact information must be configured by the business before launch.</p></> : <><h2>Booking requests</h2><p>Submitting a booking request does not confirm a reservation. The rental team checks availability and confirms or rejects the request.</p><h2>Rates and deposits</h2><p>Any rental estimate is subject to final confirmation. Security deposits, late fees, payment terms and cancellation terms must be confirmed before the booking is approved.</p><h2>Ride conditions</h2><p>Customers should follow local rules, check route access and weather, use appropriate safety equipment and return the bicycle at the agreed time.</p><h2>Business details</h2><p>Replace this text with the final terms, business identity, contact details, cancellation policy and applicable jurisdiction before launch.</p></>}</article></section></>
}

function NotFoundPage({ navigate, title = 'This page took a wrong turn.', copy = 'The page may have moved or no longer be available.' }: { navigate: (to: string) => void; title?: string; copy?: string }) {
  return <section className="not-found"><div className="container"><div className="eyebrow dark-eyebrow">404 · OFF ROUTE</div><h1>{title}</h1><p>{copy}</p><Link to="/" navigate={navigate} className="btn btn-dark">Back to home <ArrowRight size={15} /></Link></div></section>
}

function Spec({ label, value }: { label: string; value: string }) {
  return <div className="spec-item"><small>{label}</small><b>{value || 'To be confirmed'}</b></div>
}

function BookingPage({ bikes }: { bikes: Bike[] }) {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [bikeId, setBikeId] = useState(Number(searchParams.get('bike')) || bikes[0]?.id || 0)
  const [form, setForm] = useState({ customer_name: '', phone: '', email: '', customer_message: '', date: '', time: '09:00', duration: '2' })
  const [message, setMessage] = useState('')
  const [confirmation, setConfirmation] = useState<Booking | null>(null)
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => {
    if (bikes.length && !bikes.some(item => item.id === bikeId)) setBikeId(bikes[0].id)
  }, [bikes, bikeId])
  const bike = bikes.find(item => item.id === bikeId)
  const hours = Number(form.duration)
  const estimate = useMemo(() => {
    if (!bike) return null
    if (hours <= 1 && bike.hourly_rate != null) return bike.hourly_rate
    if (hours <= 2 && bike.hourly_rate != null) return bike.hourly_rate * hours
    if (hours <= 6 && bike.half_day_rate != null) return bike.half_day_rate
    if (hours <= 24 && bike.full_day_rate != null) return bike.full_day_rate
    return bike.hourly_rate == null ? null : bike.hourly_rate * hours
  }, [bike, hours])
  const totalEstimate = estimate == null ? null : estimate + (bike?.security_deposit || 0)
  const update = (key: keyof typeof form, value: string) => setForm(current => ({ ...current, [key]: value }))
  const nextStep = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (event.currentTarget.form?.reportValidity()) { setMessage(''); setStep(current => current + 1) }
  }
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setMessage('')
    const start = new Date(`${form.date}T${form.time}:00+05:30`)
    if (start.getTime() <= Date.now()) { setMessage('Please choose a future pickup time in India Standard Time.'); setStep(1); return }
    setSubmitting(true)
    try {
      const result = await request<Booking>('/api/bookings', { method: 'POST', body: JSON.stringify({ bike_id: bikeId, customer_name: form.customer_name, phone: form.phone, email: form.email || null, customer_message: form.customer_message, start_at: start.toISOString(), duration_hours: hours }) })
      setConfirmation(result)
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not submit your request. Please try again.') }
    finally { setSubmitting(false) }
  }
  const pickupLabel = form.date ? new Date(`${form.date}T${form.time}:00+05:30`).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : 'Choose a pickup time'
  const whatsapp = WHATSAPP && confirmation ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hello, I submitted booking ${confirmation.reference}. Please help me with the next steps.`)}` : ''

  return <>
    <PageHero eyebrow="A few details, then you’re set" title={confirmation ? 'Request received.' : 'Request your ride.'} copy={confirmation ? 'Keep your private access code to check your booking later.' : 'Choose your bike and ride time, then send your request to the local team.'} image={assetUrl(bike?.image_url || photo.bicycle)} />
    <section className="page-section booking-section"><div className="container booking-layout">
      {confirmation ? <section className="booking-confirmation"><span className="confirmation-icon"><Check /></span><div className="eyebrow dark-eyebrow">Request received · Pending approval</div><h2>Your ride request is in.</h2><p>The team will check availability and contact you. This is not a confirmed reservation until it is approved.</p><div className="reference-box"><small>BOOKING REFERENCE</small><strong>{confirmation.reference}</strong></div><div className="reference-box"><small>PRIVATE ACCESS CODE · SAVE THIS</small><strong>{confirmation.lookup_token}</strong></div><div className="confirmation-actions"><Link to="/my-bookings" navigate={navigate} className="btn btn-dark">View booking details</Link>{whatsapp && <a className="btn btn-outline" href={whatsapp} target="_blank" rel="noreferrer">Ask on WhatsApp</a>}</div><button className="text-link" onClick={async () => { await navigator.clipboard?.writeText(`${confirmation.reference} ${confirmation.lookup_token || ''}`); setMessage('Reference and access code copied.') }}>Copy booking details</button>{message && <p className="form-message" role="status">{message}</p>}</section> : <form className="booking-form" onSubmit={submit}>
        <ol className="booking-steps">{['Ride','Details','Review'].map((label,index)=><li key={label} className={step===index+1?'current':step>index+1?'complete':''}><span>{step>index+1?'✓':`0${index+1}`}</span>{label}</li>)}</ol>
        {step===1 && <section className="wizard-step"><div className="form-step"><span>01</span><div><h2>Choose your ride</h2><p>Select a bike and pickup time.</p></div></div>{bikes.length ? <><label>Choose a bicycle<select className="field" required value={bikeId} onChange={event=>setBikeId(Number(event.target.value))}>{bikes.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label><div className="form-row"><label>Pickup date<input className="field" type="date" required min={today()} value={form.date} onChange={event=>update('date',event.target.value)}/></label><label>Pickup time<input className="field" type="time" required value={form.time} onChange={event=>update('time',event.target.value)}/></label></div><div className="duration-controls"><span className="duration-label">Rental duration</span><div className="duration-presets">{[['1','1 hr'],['2','2 hr'],['4','4 hr'],['6','Half day'],['8','Full day']].map(([value,label])=><button type="button" key={value} className={form.duration===value?'duration-choice selected':'duration-choice'} aria-pressed={form.duration===value} onClick={()=>update('duration',value)}>{label}</button>)}</div><label>Custom duration in hours<input className="field" type="number" min="0.5" max="24" step="0.5" required value={form.duration} onChange={event=>update('duration',event.target.value)}/></label></div><button type="button" className="btn btn-dark" onClick={nextStep}>Continue to details <ArrowRight size={16}/></button></>:<p className="notice">No active bikes are available. Please contact the rental team.</p>}</section>}
        {step===2 && <section className="wizard-step"><div className="form-step"><span>02</span><div><h2>Your details</h2><p>We’ll use these to follow up on your request.</p></div></div><label>Full name<input className="field" required minLength={2} maxLength={120} autoComplete="name" value={form.customer_name} onChange={event=>update('customer_name',event.target.value)}/></label><div className="form-row"><label>Mobile number<input className="field" type="tel" required minLength={7} maxLength={30} autoComplete="tel" value={form.phone} onChange={event=>update('phone',event.target.value)}/></label><label>Email <span className="optional">Optional</span><input className="field" type="email" autoComplete="email" value={form.email} onChange={event=>update('email',event.target.value)}/></label></div><label>Note for the team <span className="optional">Optional</span><textarea className="field" rows={4} maxLength={1000} value={form.customer_message} onChange={event=>update('customer_message',event.target.value)}/></label><div className="wizard-actions"><button type="button" className="btn btn-outline" onClick={()=>setStep(1)}>Back</button><button type="button" className="btn btn-dark" onClick={nextStep}>Review request <ArrowRight size={16}/></button></div></section>}
        {step===3 && <section className="wizard-step"><div className="form-step"><span>03</span><div><h2>Review your request</h2><p>Check these details before sending.</p></div></div><div className="review-summary"><Spec label="Bicycle" value={bike?.name || 'Not selected'}/><Spec label="Pickup" value={pickupLabel}/><Spec label="Duration" value={`${hours} hours`}/><Spec label="Rental estimate" value={money(estimate)}/><Spec label="Security deposit" value={bike?.security_deposit == null?'To be confirmed':money(bike.security_deposit)}/><Spec label="Estimated total with deposit" value={money(totalEstimate)}/><Spec label="Customer" value={form.customer_name}/></div><p className="form-legal">No payment is collected here. The rental team will confirm availability, the final price and deposit before approval.</p><div className="wizard-actions"><button type="button" className="btn btn-outline" onClick={()=>setStep(2)}>Back</button><button className="btn btn-dark" disabled={submitting}>{submitting?'Sending request…':'Submit booking request'} <ArrowRight size={16}/></button></div></section>}
        {message&&<p className="form-message" role="status">{message}</p>}
      </form>}
      <aside className="booking-aside"><div className="booking-aside-image"><img src={assetUrl(bike?.image_url||photo.bicycle)} alt={bike?.name||'Mountain bike'}/></div><div className="booking-summary"><div className="eyebrow dark-eyebrow">Your estimate</div><h3>{bike?.name||'Choose a bike'}</h3><p>{bike?.model||'Mountain bike rental'}</p><div className="summary-line"><span>{hours||2} hour{hours===1?'':'s'}</span><strong>{money(estimate)}</strong></div>{bike?.security_deposit!=null&&<div className="summary-line"><span>Security deposit</span><strong>{money(bike.security_deposit)}</strong></div>}<small>Final rate and availability are confirmed by the rental team. Booking requests stay pending until approved.</small></div><div className="support-note"><ShieldCheck/><span><b>Request-first booking</b><small>No payment is collected on this page.</small></span></div></aside>
    </div></section>
  </>
}

function AdminPage() {
  const [token, setToken] = useState('')
  const [email, setEmail] = useState('admin@example.com')
  const [password, setPassword] = useState('')
  const [bookings, setBookings] = useState<Booking[]>([])
  const [bikes, setBikes] = useState<Bike[]>([])
  const [filter, setFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [feedback, setFeedback] = useState('')
  const [busy, setBusy] = useState(false)
  const load = async (auth = token) => {
    try { const [bookingData, bikeData] = await Promise.all([request<Booking[]>('/api/admin/bookings', {}, auth), request<Bike[]>('/api/admin/bikes', {}, auth)]); setBookings(bookingData); setBikes(bikeData) }
    catch (error) { setFeedback(error instanceof Error ? error.message : 'Could not load dashboard.') }
  }
  const login = async (event: FormEvent) => {
    event.preventDefault(); setFeedback(''); setBusy(true)
    try { const result = await request<{ access_token: string }>('/api/admin/login', { method: 'POST', body: JSON.stringify({ email, password }) }); setToken(result.access_token); await load(result.access_token) }
    catch (error) { setFeedback(error instanceof Error ? error.message : 'Sign in failed.') }
    finally { setBusy(false) }
  }
  const changeStatus = async (booking: Booking, status: string) => {
    try { await request(`/api/admin/bookings/${booking.id}`, { method: 'PATCH', body: JSON.stringify({ status }) }, token); await load() }
    catch (error) { setFeedback(error instanceof Error ? error.message : 'Could not update booking.') }
  }
  const saveBike = async (bike: Bike) => {
    try {
      const { id, ...fields } = bike
      await request(id ? `/api/admin/bikes/${id}` : '/api/admin/bikes', { method: id ? 'PATCH' : 'POST', body: JSON.stringify(fields) }, token)
      await load(); setFeedback('Bike settings saved.')
    }
    catch (error) { setFeedback(error instanceof Error ? error.message : 'Could not save bike.') }
  }
  const deleteBike = async (bike: Bike) => {
    if (!window.confirm(`Delete ${bike.name}? Bikes with booking history cannot be removed.`)) return
    try { await request(`/api/admin/bikes/${bike.id}`, { method: 'DELETE' }, token); await load(); setFeedback('Bike removed.') }
    catch (error) { setFeedback(error instanceof Error ? error.message : 'Could not remove bike.') }
  }
  const visible = bookings.filter(booking => (filter === 'all' || booking.status === filter) && `${booking.reference} ${booking.customer_name} ${booking.phone}`.toLowerCase().includes(searchQuery.toLowerCase()) && (!dateFilter || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(booking.start_at)) === dateFilter))
  const panel = <div className="admin-panel"><div className="admin-heading"><div><div className="eyebrow dark-eyebrow">Owner access</div><h1>Rental dashboard</h1></div><span className="admin-lock"><ShieldCheck size={17} /> Secure owner access</span></div>
    {!token ? <form onSubmit={login} className="admin-login"><p>Sign in to review booking requests and update the fleet.</p><label>Email<input className="field" type="email" required autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} /></label><label>Password<input className="field" type="password" required autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} /></label><button className="btn btn-dark" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={16} /></button></form> : <><div className="admin-toolbar"><span>Fleet and reservation overview</span><div><button className="btn btn-outline" onClick={() => load()}>Refresh</button><button className="text-link" onClick={() => { setToken(''); setPassword('') }}>Sign out</button></div></div><div className="admin-stats"><Stat label="Total requests" value={bookings.length} /><Stat label="Pending" value={bookings.filter(item => item.status === 'pending').length} /><Stat label="Approved" value={bookings.filter(item => item.status === 'approved').length} /><Stat label="Completed" value={bookings.filter(item => item.status === 'completed').length} /><Stat label="Cancelled" value={bookings.filter(item => item.status === 'cancelled').length} /><Stat label="Available bikes" value={bikes.filter(item => item.active).length} /><Stat label="Unavailable bikes" value={bikes.filter(item => !item.active).length} /><Stat label="Estimated revenue" value={money(bookings.filter(item => item.status === 'approved' || item.status === 'completed').reduce((sum,item)=>sum+(item.quoted_price||0),0))} /></div><div className="admin-section-heading"><h2>Booking requests</h2><input className="field" placeholder="Search reference, name or phone" value={searchQuery} onChange={event=>setSearchQuery(event.target.value)}/><input className="field" type="date" aria-label="Filter by pickup date" value={dateFilter} onChange={event=>setDateFilter(event.target.value)}/><select className="field" value={filter} onChange={event => setFilter(event.target.value)}><option value="all">All requests</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="cancelled">Cancelled</option><option value="completed">Completed</option></select></div><div className="table-scroll"><table><thead><tr><th>Reference</th><th>Customer</th><th>Bike</th><th>Pickup</th><th>Status</th><th>Actions</th></tr></thead><tbody>{visible.map(item => <tr key={item.id}><td><b>{item.reference}</b></td><td>{item.customer_name}<small>{item.phone}</small></td><td>{bikes.find(bike => bike.id === item.bike_id)?.name || item.bike_id}</td><td>{new Date(item.start_at).toLocaleString()}</td><td><span className={`status-pill ${item.status}`}>{item.status}</span></td><td><div className="admin-actions">{item.status === 'pending' && <><button onClick={() => changeStatus(item, 'approved')}>Approve</button><button onClick={() => changeStatus(item, 'rejected')}>Reject</button></>}{item.status === 'approved' && <><button onClick={() => changeStatus(item, 'completed')}>Complete</button><button onClick={() => changeStatus(item, 'cancelled')}>Cancel</button></>}</div></td></tr>)}</tbody></table>{visible.length === 0 && <p className="table-empty">No requests in this view.</p>}</div><h2 className="admin-subtitle">Fleet settings</h2><div className="admin-bike-grid"><BikeEditor key="new-bike" bike={{id:0,name:"",model:"Mountain bike",description:"",gears:"To be confirmed",frame_size:"To be confirmed",wheel_size:"To be confirmed",features:"",image_url:"",active:true,hourly_rate:null,half_day_rate:null,full_day_rate:null,security_deposit:null,late_fee_per_hour:null}} onSave={saveBike} token={token}/>{bikes.map(bike => <BikeEditor key={bike.id} bike={bike} onSave={saveBike} onDelete={deleteBike} token={token}/>)}</div><AdminTools token={token} /><PasswordChangeForm token={token} /></>}
    {feedback && <p className="form-message" role="status">{feedback}</p>}</div>
  return <section className="admin-page"><div className="container">{panel}</div></section>
}

function PasswordChangeForm({ token }: { token: string }) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [feedback, setFeedback] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setFeedback('')
    try {
      const result = await request<{ message: string }>('/api/admin/change-password', { method: 'POST', body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }) }, token)
      setFeedback(result.message); setCurrentPassword(''); setNewPassword('')
    } catch (error) { setFeedback(error instanceof Error ? error.message : 'Could not change the password.') }
    finally { setBusy(false) }
  }
  return <details className="password-change"><summary>Change admin password</summary><form onSubmit={submit}><label>Current password<input className="field" type="password" autoComplete="current-password" minLength={8} required value={currentPassword} onChange={event=>setCurrentPassword(event.target.value)}/></label><label>New password <span className="optional">At least 12 characters</span><input className="field" type="password" autoComplete="new-password" minLength={12} required value={newPassword} onChange={event=>setNewPassword(event.target.value)}/></label><button className="btn btn-dark" disabled={busy}>{busy?'Saving…':'Update password'}</button>{feedback&&<p className="form-message" role="status">{feedback}</p>}</form></details>
}

function AdminTools({ token }: { token: string }) {
  const [routes, setRoutes] = useState<RentalRoute[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [images, setImages] = useState<GalleryImage[]>([])
  const [messages, setMessages] = useState<ContactMessage[]>([])
  const [tab, setTab] = useState('Routes')
  const [routeDraft, setRouteDraft] = useState<Partial<RentalRoute> | null>(null)
  const [notice, setNotice] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [imageAlt, setImageAlt] = useState('')
  const [imageCategory, setImageCategory] = useState('Island Landscapes')
  const load = async () => {
    const results = await Promise.allSettled([
      request<RentalRoute[]>('/api/admin/routes', {}, token), request<Review[]>('/api/admin/reviews', {}, token),
      request<GalleryImage[]>('/api/admin/gallery', {}, token), request<ContactMessage[]>('/api/admin/contact', {}, token),
    ])
    if (results[0].status === 'fulfilled') setRoutes(results[0].value)
    if (results[1].status === 'fulfilled') setReviews(results[1].value)
    if (results[2].status === 'fulfilled') setImages(results[2].value)
    if (results[3].status === 'fulfilled') setMessages(results[3].value)
  }
  useEffect(() => { void load() }, [token])
  const saveRoute = async (event: FormEvent) => {
    event.preventDefault(); if (!routeDraft) return
    const { id, ...fields } = routeDraft
    try { await request(id ? `/api/admin/routes/${id}` : '/api/admin/routes', { method: id ? 'PATCH' : 'POST', body: JSON.stringify(fields) }, token); setRouteDraft(null); await load(); setNotice('Route saved.') }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Could not save route.') }
  }
  const removeRoute = async (route: RentalRoute) => {
    if (!window.confirm(`Remove ${route.title}?`)) return
    try { await request(`/api/admin/routes/${route.id}`, { method: 'DELETE' }, token); await load() }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Could not remove route.') }
  }
  const addImage = async (event: FormEvent) => {
    event.preventDefault()
    try { await request('/api/admin/gallery', { method: 'POST', body: JSON.stringify({ image_url: imageUrl, alt_text: imageAlt, category: imageCategory }) }, token); setImageUrl(''); setImageAlt(''); await load(); setNotice('Gallery image added.') }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Could not add image.') }
  }
  const uploadGalleryFile = async (file: File | undefined) => {
    if (!file) return
    try { setImageUrl(await uploadImage(file, token)); setImageAlt(file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ')) }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Image upload failed.') }
  }
  const moderate = async (review: Review, approved: boolean) => {
    try { await request(`/api/admin/reviews/${review.id}?approved=${approved}`, { method: 'PATCH' }, token); await load() }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Could not update review.') }
  }
  const removeImage = async (image: GalleryImage) => {
    if (!window.confirm('Remove this gallery image?')) return
    try { await request(`/api/admin/gallery/${image.id}`, { method: 'DELETE' }, token); await load() }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Could not remove image.') }
  }
  const markRead = async (message: ContactMessage) => {
    try { await request(`/api/admin/contact/${message.id}?read=${!message.read}`, { method: 'PATCH' }, token); await load() }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Could not update message.') }
  }
  return <section className="admin-content-tools"><nav className="admin-tabs" aria-label="Content management">{['Routes','Gallery','Reviews','Messages'].map(name => <button className={tab === name ? 'selected' : ''} key={name} onClick={() => setTab(name)}>{name}{name === 'Messages' && messages.some(message => !message.read) ? ' ·' : ''}</button>)}</nav>
    {tab === 'Routes' && <section className="admin-tool-section"><div className="admin-section-heading"><h2>Route management</h2><button className="btn btn-dark" onClick={() => setRouteDraft({ title: '', start_location: '', end_location: '', description: '', distance_note: 'To be verified', duration_note: 'To be verified', map_url: '', photo_url: '', difficulty: 'To be verified', road_condition: 'To be verified', terrain: 'To be verified', best_time: 'To be verified', safety_note: 'Check local conditions before riding.', active: true })}>Add route</button></div>{routeDraft && <form className="route-editor" onSubmit={saveRoute}><h3>{routeDraft.id ? 'Edit route' : 'New route'}</h3><div className="admin-rate-grid">{([['title','Title'],['start_location','Starting point'],['end_location','Destination'],['distance_note','Distance'],['duration_note','Duration'],['difficulty','Difficulty'],['road_condition','Road conditions'],['terrain','Terrain'],['best_time','Best time'],['map_url','Map link'],['photo_url','Photo URL']] as const).map(([key,label])=><label key={key}>{label}<input className="field" required={key==='title'||key==='start_location'||key==='end_location'} value={String(routeDraft[key] || '')} onChange={event=>setRouteDraft({...routeDraft,[key]:event.target.value})}/></label>)}</div><label>Upload route photo<input className="field" type="file" accept="image/jpeg,image/png,image/webp" onChange={async event=>{const file=event.target.files?.[0];if(!file)return;try{const url=await uploadImage(file,token);setRouteDraft({...routeDraft,photo_url:url})}catch(error){setNotice(error instanceof Error?error.message:"Image upload failed.")}}}/></label><label>Description<textarea className="field" rows={3} value={routeDraft.description || ''} onChange={event=>setRouteDraft({...routeDraft,description:event.target.value})}/></label><label>Safety note<textarea className="field" rows={2} value={routeDraft.safety_note || ''} onChange={event=>setRouteDraft({...routeDraft,safety_note:event.target.value})}/></label><label className="active-toggle"><input type="checkbox" checked={routeDraft.active !== false} onChange={event=>setRouteDraft({...routeDraft,active:event.target.checked})}/> Show route publicly</label><button className="btn btn-dark">Save route</button><button type="button" className="btn btn-outline" onClick={()=>setRouteDraft(null)}>Cancel</button></form>}<div className="admin-route-list">{routes.map(route=><article key={route.id}><div><b>{route.title}</b><small>{route.start_location} → {route.end_location} · {route.active?'Published':'Hidden'}</small></div><button onClick={()=>setRouteDraft(route)}>Edit</button><button onClick={()=>removeRoute(route)}>Delete</button></article>)}</div></section>}
    {tab === 'Gallery' && <section className="admin-tool-section"><h2>Gallery management</h2><form className="gallery-admin-form" onSubmit={addImage}><label>Image URL<input className="field" required value={imageUrl} onChange={event=>setImageUrl(event.target.value)} placeholder="Upload an image or paste an HTTPS URL"/></label><label>Choose upload<input className="field" type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>void uploadGalleryFile(event.target.files?.[0])}/></label><div className="admin-rate-grid"><label>Category<select className="field" value={imageCategory} onChange={event=>setImageCategory(event.target.value)}>{['Mountain Bikes','Cycling Adventures','Island Landscapes','Routes'].map(category=><option key={category}>{category}</option>)}</select></label><label>Image description<input className="field" required value={imageAlt} onChange={event=>setImageAlt(event.target.value)}/></label></div><button className="btn btn-dark" disabled={!imageUrl}>Add to gallery</button></form><div className="admin-gallery-grid">{images.map(image=><article key={image.id}><img src={assetUrl(image.image_url)} alt={image.alt_text}/><div><span>{image.category}</span><button onClick={()=>removeImage(image)}>Remove</button></div></article>)}</div>{images.length===0&&<p className="table-empty">No images have been published.</p>}</section>}
    {tab === 'Reviews' && <section className="admin-tool-section"><h2>Review moderation</h2>{reviews.length ? <div className="admin-route-list">{reviews.map(review=><article key={review.id}><div><b>{'★'.repeat(review.rating)} · {review.customer_name}</b><small>{review.comment}</small><small>{review.approved?'Published':'Awaiting approval'}</small></div><button onClick={()=>moderate(review,!review.approved)}>{review.approved?'Unpublish':'Approve'}</button><button onClick={async()=>{if(window.confirm('Permanently delete this review?')){await request(`/api/admin/reviews/${review.id}`,{method:'DELETE'},token);await load()}}}>Delete</button></article>)}</div>:<p className="table-empty">No reviews have been submitted.</p>}</section>}
    {tab === 'Messages' && <section className="admin-tool-section"><h2>Contact messages</h2>{messages.length ? <div className="admin-route-list">{messages.map(message=><article key={message.id}><div><b>{message.name} · {message.email}</b><small>{message.phone || 'Phone not provided'} · {new Date(message.created_at).toLocaleString()}</small><small>{message.message}</small></div><button onClick={()=>markRead(message)}>{message.read?'Mark unread':'Mark read'}</button></article>)}</div>:<p className="table-empty">No contact messages.</p>}</section>}
    {notice && <p role="status" className="form-message">{notice}</p>}
  </section>
}

function BikeEditor({ bike, onSave, onDelete, token }: { bike: Bike; onSave: (bike: Bike) => void; onDelete?: (bike: Bike) => void; token?: string }) {
  const [value, setValue] = useState(bike)
  const [uploading, setUploading] = useState(false)
  useEffect(() => setValue(bike), [bike])
  const rates: [keyof Bike, string][] = [['hourly_rate', 'Hourly'], ['half_day_rate', 'Half day'], ['full_day_rate', 'Full day'], ['security_deposit', 'Deposit'], ['late_fee_per_hour', 'Late fee / hour']]
  const textFields: [keyof Bike, string][] = [['name','Bike name'],['model','Model'],['gears','Gears'],['frame_size','Frame size'],['wheel_size','Wheel size'],['image_url','Image URL']]
  return <div className="admin-bike"><h3>{bike.id ? bike.name : 'Add a bicycle'}</h3><div className="admin-rate-grid">{textFields.map(([key,label])=><label key={key}>{label}<input className="field" value={String(value[key] ?? '')} onChange={event=>setValue({...value,[key]:event.target.value})}/></label>)}{rates.map(([key, label]) => <label key={key}>{label}<input className="field" type="number" min="0" value={(value[key] as number | null) ?? ''} onChange={event => setValue({ ...value, [key]: event.target.value === '' ? null : Number(event.target.value) })} /></label>)}</div><label>Description<textarea className="field" rows={3} value={value.description} onChange={event=>setValue({...value,description:event.target.value})}/></label><label>Features<textarea className="field" rows={2} value={value.features} onChange={event=>setValue({...value,features:event.target.value})}/></label>{token&&<label>Upload photo<input className="field" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={async event=>{const file=event.target.files?.[0];if(!file)return;setUploading(true);try{const url=await uploadImage(file,token);setValue(current=>({...current,image_url:url}))}catch(error){window.alert(error instanceof Error?error.message:'Image upload failed.')}finally{setUploading(false)}}}/>{uploading&&<small>Uploading image…</small>}</label>}<label className="active-toggle"><input type="checkbox" checked={value.active} onChange={event => setValue({ ...value, active: event.target.checked })} /> Listed for booking</label><button className="btn btn-dark" disabled={uploading||!value.name.trim()} onClick={() => onSave(value)}>{bike.id?'Save changes':'Add bike'}</button>{bike.id>0&&onDelete&&<button className="admin-delete" onClick={()=>onDelete(bike)}>Delete bicycle</button>}</div>
}

function PageHero({ eyebrow, title, copy, image }: { eyebrow: string; title: string; copy: string; image: string }) {
  return <section className="page-hero" style={{ backgroundImage: `linear-gradient(90deg,rgba(8,30,23,.82),rgba(8,30,23,.22)),url(${image})` }}><div className="container"><div className="eyebrow"><i /> {eyebrow}</div><h1>{title}</h1><p>{copy}</p></div></section>
}

function SectionHeading({ eyebrow, title, action }: { eyebrow: string; title: string; action?: ReactNode }) {
  return <div className="section-heading"><div><div className="eyebrow dark-eyebrow">{eyebrow}</div><h2>{title}</h2></div>{action}</div>
}

function FeatureItem({ icon, title, copy }: { icon: ReactNode; title: string; copy: string }) {
  return <article className="promise-item"><span>{icon}</span><div><h3>{title}</h3><p>{copy}</p></div></article>
}

function BookingBanner({ navigate }: { navigate: (to: string) => void }) {
  return <section className="booking-banner"><div className="container booking-banner-inner"><div><div className="eyebrow">Make room for the scenic route</div><h2>Your next island day starts here.</h2></div><Link to="/booking" navigate={navigate} className="btn btn-primary">Request a ride <ArrowRight size={16} /></Link></div></section>
}

function HomeContact({ navigate }: { navigate: (to: string) => void }) {
  const whatsapp = WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hello! I would like to know more about MTB bicycle rentals in Andaman.')}` : ''
  return <section className="home-contact"><div className="container"><div><div className="eyebrow dark-eyebrow">A real person can help</div><h2>Questions before you ride?</h2><p>Talk to the rental team about bikes, booking requests and local route information.</p></div><div>{whatsapp && <a className="btn btn-dark" href={whatsapp} target="_blank" rel="noreferrer">Chat on WhatsApp <ArrowRight size={15} /></a>}<Link to="/contact" navigate={navigate} className="btn btn-outline">Contact the team</Link></div></div></section>
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return <div className="admin-stat"><span>{label}</span><b>{value}</b></div>
}

function Footer({ navigate }: { navigate: (to: string) => void }) {
  return <footer className="site-footer"><div className="container footer-main"><div><Link to="/" navigate={navigate} className="brand footer-brand"><span className="brand-mark"><BikeIcon size={21} /></span><span><b>ISLAND RIDE</b><small>ANDAMAN · MTB RENTALS</small></span></Link><p>See more of the island, at your own pace.</p></div><div className="footer-links"><div><b>Explore</b><Link to="/bikes" navigate={navigate}>Bikes</Link><Link to="/routes" navigate={navigate}>Routes</Link><Link to="/pricing" navigate={navigate}>Pricing</Link></div><div><b>Island Ride</b><Link to="/about" navigate={navigate}>Our story</Link><Link to="/contact" navigate={navigate}>Contact</Link><Link to="/my-bookings" navigate={navigate}>My Bookings</Link><Link to="/privacy-policy" navigate={navigate}>Privacy</Link><Link to="/terms" navigate={navigate}>Terms</Link><Link to="/admin" navigate={navigate}>Owner access</Link></div></div></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} Island Ride · Andaman & Nicobar Islands</span><span>Explore gently. Ride responsibly.</span></div></footer>
}

export default App

