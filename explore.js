(() => {
  const section = document.querySelector('#explore');
  const site = document.querySelector('#wedding-site');
  const categories = { coffee: 'Coffee', food: 'Food', activities: 'Things to do' };
  // Illustrative stops only. Replace this array with the couple's confirmed places.
  const places = [
    { id: 'old-town-coffee', area: 'temecula', category: 'coffee', title: 'A slow morning in Old Town', description: 'A coffee stop before a day of exploring. Our favorite café is coming soon.', coordinates: [33.494, -117.148], search: 'Old Town Temecula California' },
    { id: 'old-town-lunch', area: 'temecula', category: 'food', title: 'A little lunch downtown', description: 'Something delicious to share with friends. Restaurant pick coming soon.', coordinates: [33.491, -117.146], search: 'Old Town Temecula California' },
    { id: 'wine-country', area: 'temecula', category: 'activities', title: 'An afternoon in wine country', description: 'Leave a little time to wander. Our activity recommendations are on their way.', coordinates: [33.525, -117.062], search: 'Temecula Valley Wine Country California' },
    { id: 'sd-coffee', area: 'san-diego', category: 'coffee', title: 'Coffee by the coast', description: 'An easy start to a San Diego day. Our favorite café is coming soon.', coordinates: [32.85, -117.269], search: 'La Jolla San Diego California' },
    { id: 'sd-food', area: 'san-diego', category: 'food', title: 'A bite in Little Italy', description: 'Make a little room for something good. Restaurant pick coming soon.', coordinates: [32.724, -117.168], search: 'Little Italy San Diego California' },
    { id: 'sd-wander', area: 'san-diego', category: 'activities', title: 'A day to wander', description: 'A little exploring before heading home. Our San Diego itinerary is coming soon.', coordinates: [32.731, -117.145], search: 'Balboa Park San Diego California' },
  ];
  const list = document.querySelector('#explore-list');
  const selection = document.querySelector('#explore-selection');
  const message = document.querySelector('#explore-map-message');
  const status = document.querySelector('#explore-map-status');
  const retry = document.querySelector('#explore-map-retry');
  let area = 'temecula';
  let category = 'all';
  let selectedId = null;
  let map;
  let markers = new Map();
  let loading = false;

  function visiblePlaces() {
    return places.filter((place) => place.area === area && (category === 'all' || place.category === category));
  }

  function fitStops() {
    if (!map) return;
    const bounds = window.L.latLngBounds(visiblePlaces().map((place) => place.coordinates));
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14, animate: false });
  }

  function showSelection(place) {
    selectedId = place.id;
    selection.replaceChildren();
    const heading = document.createElement('h3');
    heading.textContent = place.title;
    const description = document.createElement('p');
    description.textContent = 'Sample stop · Exact location and recommendation coming soon.';
    const link = document.createElement('a');
    link.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.search)}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Explore this area ↗';
    selection.append(heading, description, link);
    list.querySelectorAll('.explore-place').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.place === place.id));
    });
    markers.forEach((marker, id) => {
      marker.getElement()?.classList.toggle('is-selected', id === place.id);
      marker.setZIndexOffset(id === place.id ? 1000 : 0);
    });
  }

  function render() {
    const visible = visiblePlaces();
    selectedId = null;
    selection.innerHTML = '<h3>A little something for everyone</h3><p>Choose a pin or a stop to take a closer look.</p>';
    document.querySelector('#explore-count').textContent = `${visible.length} sample ${visible.length === 1 ? 'stop' : 'stops'}`;
    section.querySelector('.explore-list-heading h2').textContent = area === 'temecula' ? 'Around Temecula' : 'A day in San Diego';
    list.replaceChildren();
    markers.forEach((marker) => marker.remove());
    markers.clear();
    visible.forEach((place, index) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'explore-place';
      button.dataset.place = place.id;
      button.setAttribute('aria-pressed', 'false');
      // All content here comes from the fixed sample data above.
      button.innerHTML = `<span class="explore-place-number" aria-hidden="true">${index + 1}</span><span><span class="explore-place-category">${categories[place.category]} · Sample</span><span class="explore-place-title">${place.title}</span><span class="explore-place-description">${place.description}</span></span>`;
      button.addEventListener('click', () => {
        showSelection(place);
        if (map) {
          map.setView(place.coordinates, 14, { animate: !matchMedia('(prefers-reduced-motion: reduce)').matches });
          markers.get(place.id).openPopup();
        }
      });
      item.append(button);
      list.append(item);
      if (map) {
        const marker = window.L.marker(place.coordinates, {
          icon: window.L.divIcon({ className: 'explore-pin', html: `<span><b>${index + 1}</b></span>`, iconSize: [36, 44], iconAnchor: [8, 39], popupAnchor: [9, -34] }),
          title: `${place.title} (sample stop)`,
          alt: `Select ${place.title}`,
        }).addTo(map);
        const popup = document.createElement('div');
        const title = document.createElement('strong');
        title.textContent = place.title;
        const note = document.createElement('p');
        note.textContent = 'Sample stop · Final recommendation coming soon';
        popup.append(title, note);
        marker.bindPopup(popup);
        marker.on('click', () => showSelection(place));
        markers.set(place.id, marker);
      }
    });
    fitStops();
  }

  function loadResource(tag, attributes) {
    return new Promise((resolve, reject) => {
      const element = Object.assign(document.createElement(tag), attributes);
      element.onload = resolve;
      element.onerror = () => { element.remove(); reject(new Error('Map resource unavailable')); };
      document.head.append(element);
    });
  }

  async function initializeMap() {
    if (site.hidden || section.hidden || loading) return;
    if (map) { requestAnimationFrame(() => map.invalidateSize({ pan: false })); return; }
    loading = true;
    message.hidden = false;
    retry.hidden = true;
    status.textContent = 'Loading the map…';
    try {
      // Load the map only when a guest opens Explore.
      await Promise.all([
        window.L ? Promise.resolve() : loadResource('script', { src: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js' }),
        document.querySelector('#explore-leaflet-css') ? Promise.resolve() : loadResource('link', { id: 'explore-leaflet-css', rel: 'stylesheet', href: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css' }),
      ]);
      map = window.L.map('explore-map', { scrollWheelZoom: false, zoomAnimation: false, fadeAnimation: false }).setView([33.5, -117.13], 12);
      window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map).on('tileerror', () => {
        section.querySelector('.explore-map-note').textContent = 'Map tiles are unavailable right now. You can still browse the sample stops below. Pins are illustrative; final recommendations are coming soon.';
      });
      message.hidden = true;
      document.querySelector('#explore-reset').hidden = false;
      render();
      // The section may have been hidden while the resources were loading.
      if (!section.hidden) requestAnimationFrame(() => { map.invalidateSize(); fitStops(); });
    } catch (_) {
      status.textContent = 'The map couldn’t load. You can still browse the sample stops below.';
      retry.hidden = false;
    } finally {
      loading = false;
    }
  }

  section.querySelectorAll('[data-area]').forEach((button) => button.addEventListener('click', () => {
    area = button.dataset.area;
    section.querySelectorAll('[data-area]').forEach((option) => option.setAttribute('aria-pressed', String(option === button)));
    render();
  }));
  section.querySelectorAll('[data-category]').forEach((button) => button.addEventListener('click', () => {
    category = button.dataset.category;
    section.querySelectorAll('[data-category]').forEach((option) => option.setAttribute('aria-pressed', String(option === button)));
    render();
  }));
  document.querySelector('#explore-reset').addEventListener('click', () => { map.closePopup(); fitStops(); });
  retry.addEventListener('click', initializeMap);
  new MutationObserver(initializeMap).observe(section, { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(initializeMap).observe(site, { attributes: true, attributeFilter: ['hidden'] });
  render();
  initializeMap();
})();
