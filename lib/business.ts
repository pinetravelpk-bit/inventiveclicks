// Business profile for structured data, llms.txt and contact details. The values come
// from /admin/settings (lib/settings.ts); empty values are left out of the markup.
import {defaultSettings,type Settings} from './settings-shared';

export const siteUrl='https://inventiveclicks.com';
export const organizationId=siteUrl+'/#organization';

export function businessFrom(s:Settings){
  return{
    name:s.name,url:siteUrl,tagline:s.tagline,description:s.description,email:s.email,telephone:s.phone,
    address:{streetAddress:s.street,addressLocality:s.city,addressRegion:s.region,postalCode:s.postalCode,addressCountry:s.country},
    geo:{latitude:s.latitude,longitude:s.longitude},areaServed:s.areaServed,openingHours:s.hours,
    sameAs:Object.values(s.social).filter(Boolean),foundingDate:s.foundingDate,priceRange:s.priceRange,
  };
}
// Static fallback for code that runs without settings (keeps old imports working).
export const business=businessFrom(defaultSettings);

function clean<T extends Record<string, unknown>>(o: T) {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v != null && !(Array.isArray(v) && v.length === 0)));
}

// Organization schema; becomes ProfessionalService (a LocalBusiness type) once a real address is set.
export function organizationSchema(serviceNames: string[], s: Settings = defaultSettings) {
  const b = businessFrom(s);
  const hasAddress = Boolean(b.address.streetAddress && b.address.addressLocality && b.address.addressCountry);
  return clean({
    '@type': hasAddress ? ['Organization', 'ProfessionalService'] : 'Organization',
    '@id': organizationId,
    name: b.name,
    url: b.url,
    slogan: b.tagline,
    description: b.description,
    logo: { '@type': 'ImageObject', url: b.url + '/logo.png', width: 512, height: 512 },
    image: b.url + '/opengraph-image.jpg',
    email: b.email,
    telephone: b.telephone,
    foundingDate: b.foundingDate,
    priceRange: hasAddress ? b.priceRange : '',
    address: hasAddress ? { '@type': 'PostalAddress', ...clean(b.address) } : '',
    geo: b.geo.latitude && b.geo.longitude ? { '@type': 'GeoCoordinates', latitude: Number(b.geo.latitude), longitude: Number(b.geo.longitude) } : '',
    areaServed: b.areaServed.map(name => ({ '@type': 'Place', name })),
    openingHoursSpecification: b.openingHours.map(h => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.days, opens: h.opens, closes: h.closes })),
    sameAs: b.sameAs,
    contactPoint: b.email || b.telephone ? clean({ '@type': 'ContactPoint', contactType: 'sales', email: b.email, telephone: b.telephone, availableLanguage: ['English', 'Urdu'] }) : '',
    knowsAbout: serviceNames,
    hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Digital marketing and web services', itemListElement: serviceNames.map(name => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name } })) },
  });
}
