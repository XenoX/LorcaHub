interface GoogleMapProps {
  address: string;
  className?: string;
}

export function GoogleMap({ address, className = '' }: GoogleMapProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  if (!apiKey) {
    return null;
  }

  // Encode the address for URL
  const encodedAddress = encodeURIComponent(address);

  // Use Google Maps Embed API
  const mapUrl = `https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${encodedAddress}&zoom=15`;

  return (
    <div className={`relative w-full ${className}`}>
      <iframe
        width="100%"
        height="100%"
        style={{
          border: 0,
          minHeight: '300px',
          filter: 'invert(90%) hue-rotate(180deg) brightness(95%) contrast(90%)'
        }}
        loading="lazy"
        allowFullScreen
        referrerPolicy="no-referrer-when-downgrade"
        src={mapUrl}
        className="rounded-lg"
      />
    </div>
  );
}
