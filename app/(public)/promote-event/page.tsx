/**
 * Promote Your Event page - Event submission form with pricing tiers
 */

'use client';

import { useState, useEffect } from 'react';
import { AppImage } from '@/components/AppImage';
import { AuthModal } from '@/components/AuthModal';
import { useAuth } from '@/hooks/useAuth';
import { useTranslations } from '@/hooks/useTranslations';
import { validateVideoUrl } from '@/utils/videoValidation';

interface EventFormData {
  title: string;
  category: string;
  description: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  location: {
    venue: string;
    city: string;
    region: string;
    address: string;
    country: string;
  };
  posterImage: string;
  bannerImage: string;
  images: Array<{
    url: string;
    caption: string;
    order: number;
  }>;
  capacity: number;
  ticketing: Array<{
    label: string;
    price: number;
    currency: string;
  }>;
  ticketUrl: string;
  organizer: {
    name: string;
    email: string;
    phone: string;
    website: string;
  };
  highlights: string[];
  media: Array<{
    url: string;
    platform: 'youtube' | 'facebook' | 'vimeo';
    videoId: string;
    embedUrl: string;
  }>;
  pricingTier: 'basic' | 'premium';
}

const PRICING_TIERS = [
  {
    id: 'basic',
    price: 4.99,
    imageLimit: 1,
    videoLimit: 0,
  },
  {
    id: 'premium',
    price: 9.99,
    imageLimit: 5,
    videoLimit: 2,
  },
] as const;

export default function PromoteEventPage() {
  const t = useTranslations();
  const copy = t.promoteEventForm;
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState<'basic' | 'premium'>('basic');
  const [formData, setFormData] = useState<EventFormData>({
    title: '',
    category: '',
    description: '',
    startDate: '',
    endDate: '',
    startTime: '19:00',
    endTime: '23:59',
    location: {
      venue: '',
      city: '',
      region: '',
      address: '',
      country: '',
    },
    posterImage: '',
    bannerImage: '',
    images: [],
    capacity: 0,
    ticketing: [
      { label: 'General', price: 0, currency: 'EUR' },
    ],
    ticketUrl: '',
    organizer: {
      name: '',
      email: '',
      phone: '',
      website: '',
    },
    highlights: [],
    media: [],
    pricingTier: 'basic',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const { isAuthenticated, authStatus } = useAuth();

  // Log auth status for debugging
  useEffect(() => {
    console.log('[PromoteEvent] Auth status:', authStatus, 'isAuthenticated:', isAuthenticated);
  }, [authStatus, isAuthenticated]);

  // Upload image to Cloudinary
  const uploadImageToCloudinary = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Failed to upload image');
    }

    const data = await response.json();
    return data.url;
  };

  const eventCategories = [
    { value: 'Music', label: copy.categories.music },
    { value: 'Sports', label: copy.categories.sports },
    { value: 'Theater', label: copy.categories.theater },
    { value: 'Comedy', label: copy.categories.comedy },
    { value: 'Conferences', label: copy.categories.conferences },
    { value: 'Festivals', label: copy.categories.festivals },
    { value: 'Exhibitions', label: copy.categories.exhibitions },
    { value: 'Workshops', label: copy.categories.workshops },
    { value: 'Fundraising', label: copy.categories.fundraising },
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name.startsWith('location.')) {
      const key = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        location: { ...prev.location, [key]: value }
      }));
    } else if (name.startsWith('organizer.')) {
      const key = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        organizer: { ...prev.organizer, [key]: value }
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // Validate required fields
      if (!formData.title || !formData.category || !formData.startDate || !formData.description) {
        setError(copy.errors.requiredFields);
        setLoading(false);
        return;
      }

      if (!formData.location.venue) {
        setError(copy.errors.venue);
        setLoading(false);
        return;
      }

      if (!formData.capacity || formData.capacity <= 0) {
        setError(copy.errors.capacity);
        setLoading(false);
        return;
      }

      if (!formData.organizer.name) {
        setError(copy.errors.organizer);
        setLoading(false);
        return;
      }

      if (!formData.posterImage) {
        setError(copy.errors.poster);
        setLoading(false);
        return;
      }

      const submitData = {
        ...formData,
        pricingTier: selectedTier,
        published: true,
      };

      // Check if payment is required for selected tier (both basic and premium require payment)
      // Save event data to session storage for after payment
      sessionStorage.setItem('pendingEventData', JSON.stringify(submitData));
      
      // Redirect to event payment page
      window.location.href = `/event-payment?tier=${selectedTier}`;
      return;

      console.log('Submitting event data:', submitData);

      const res = await fetch('/api/promote-event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(submitData),
      });

      const data = await res.json();

      console.log('API response:', data);

      if (data.success) {
        setSuccess(copy.submitted);
        setFormData({
          title: '',
          category: '',
          description: '',
          startDate: '',
          endDate: '',
          startTime: '',
          endTime: '',
          location: { venue: '', city: '', region: '', address: '', country: '' },
          posterImage: '',
          bannerImage: '',
          images: [],
          media: [],
          capacity: 0,
          ticketing: [{ label: 'General', price: 0, currency: 'EUR' }],
          ticketUrl: '',
          organizer: { name: '', email: '', phone: '', website: '' },
          highlights: [],
          pricingTier: 'basic',
        });
        // Redirect after 2 seconds
        setTimeout(() => window.location.href = '/events', 2000);
      } else {
        setError(data.error || data.message || copy.failedSubmit);
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'An error occurred';
      setError(`${copy.errorPrefix}: ${errorMsg}`);
      console.error('Submission error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <>
        <section style={{
          paddingTop: '4rem',
          paddingBottom: '4rem',
          paddingLeft: '1rem',
          paddingRight: '1rem',
          background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 50%, #ec4899 100%)',
          color: 'white',
          textAlign: 'center',
        }}>
          <div style={{ maxWidth: '600px', margin: '0 auto' }}>
            <h1 style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '1rem' }}>
              {copy.loginTitle}
            </h1>
            <p style={{ fontSize: '1.125rem', marginBottom: '2rem', color: '#f0f9ff' }}>
              {copy.loginDescription}
            </p>
            <button
              onClick={() => setIsAuthModalOpen(true)}
              style={{
                padding: '1rem 2rem',
                backgroundColor: 'white',
                color: '#7c3aed',
                borderRadius: '0.5rem',
                fontWeight: '600',
                fontSize: '1rem',
                cursor: 'pointer',
                border: 'none',
                transition: 'all 0.3s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.05)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
              }}
            >
              {copy.loginButton}
            </button>
          </div>
        </section>
        <AuthModal 
          isOpen={isAuthModalOpen} 
          onClose={() => setIsAuthModalOpen(false)}
          redirectUrl="/promote-event"
          registerAsProfessional={false}
        />
      </>
    );
  }

  return (
    <>
      {/* Hero Section */}
      <section style={{
        paddingTop: '4rem',
        paddingBottom: '4rem',
        paddingLeft: '1rem',
        paddingRight: '1rem',
        background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 50%, #ec4899 100%)',
        color: 'white',
      }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
            {copy.title}
          </h1>
          <p style={{ fontSize: '1.125rem', color: '#f0f9ff', marginBottom: '2rem' }}>
            {copy.subtitle}
          </p>
        </div>
      </section>

      {/* Pricing Tiers */}
      <section style={{ padding: '4rem 1rem', backgroundColor: '#f9fafb' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '3rem', textAlign: 'center', color: '#1f2937' }}>
            {copy.choosePlan}
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '2rem',
            marginBottom: '4rem',
          }}>
            {PRICING_TIERS.map((tier) => (
              <div
                key={tier.id}
                onClick={() => setSelectedTier(tier.id as 'basic' | 'premium')}
                style={{
                  padding: '2rem',
                  backgroundColor: selectedTier === tier.id ? '#2563eb' : 'white',
                  color: selectedTier === tier.id ? 'white' : '#1f2937',
                  borderRadius: '0.75rem',
                  border: selectedTier === tier.id ? '2px solid #2563eb' : '1px solid #e5e7eb',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  display: 'flex',
                  flexDirection: 'column',
                }}
                onMouseEnter={(e) => {
                  if (selectedTier !== tier.id) {
                    e.currentTarget.style.borderColor = '#2563eb';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(37, 99, 235, 0.1)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (selectedTier !== tier.id) {
                    e.currentTarget.style.borderColor = '#e5e7eb';
                    e.currentTarget.style.boxShadow = 'none';
                  }
                }}
              >
                <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                  {copy.tiers[tier.id].name}
                </h3>
                <p style={{ fontSize: '0.875rem', marginBottom: '1.5rem', opacity: 0.8 }}>
                  {copy.tiers[tier.id].description}
                </p>
                <div style={{ marginBottom: '1.5rem', fontSize: '1.5rem', fontWeight: 'bold' }}>
                  €{tier.price}
                  <span style={{ fontSize: '0.875rem', opacity: 0.8 }}> {copy.tiers[tier.id].duration}</span>
                </div>
                <ul style={{ listStyle: 'none', padding: 0, marginTop: 'auto', gap: '0.75rem', display: 'flex', flexDirection: 'column' }}>
                  {copy.tiers[tier.id].features.map((feature, idx) => (
                    <li key={idx} style={{ fontSize: '0.9rem', paddingLeft: '1.5rem', position: 'relative' }}>
                      <span style={{ position: 'absolute', left: 0 }}>✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Event Submission Form */}
      <section style={{ padding: '4rem 1rem', backgroundColor: 'white' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '2rem', color: '#1f2937' }}>
            {copy.eventDetails}
          </h2>

          {error && (
            <div style={{
              padding: '1rem',
              backgroundColor: '#fee2e2',
              color: '#991b1b',
              borderRadius: '0.5rem',
              marginBottom: '1.5rem',
            }}>
              {error}
            </div>
          )}

          {success && (
            <div style={{
              padding: '1rem',
              backgroundColor: '#dcfce7',
              color: '#166534',
              borderRadius: '0.5rem',
              marginBottom: '1.5rem',
            }}>
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Title */}
            <div>
              <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                {copy.eventTitle} *
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder={copy.eventTitle}
                required
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.375rem',
                  fontSize: '1rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Category */}
            <div>
              <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                {copy.category} *
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                required
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.375rem',
                  fontSize: '1rem',
                  boxSizing: 'border-box',
                }}
              >
                <option value="">{copy.selectCategory}</option>
                {eventCategories.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Date & Time Row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                  {copy.startDate} *
                </label>
                <input
                  type="date"
                  name="startDate"
                  value={formData.startDate}
                  onChange={handleInputChange}
                  required
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '1rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                  {copy.startTime}
                </label>
                <input
                  type="time"
                  name="startTime"
                  value={formData.startTime}
                  onChange={handleInputChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '1rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </div>

            {/* End Date & Time Row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                  {copy.endDate}
                </label>
                <input
                  type="date"
                  name="endDate"
                  value={formData.endDate}
                  onChange={handleInputChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '1rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                  {copy.endTime}
                </label>
                <input
                  type="time"
                  name="endTime"
                  value={formData.endTime}
                  onChange={handleInputChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '1rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </div>

            {/* Location */}
            <div>
              <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                {copy.venueName} *
              </label>
              <input
                type="text"
                name="location.venue"
                value={formData.location.venue}
                onChange={handleInputChange}
                placeholder={copy.venueName}
                required
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.375rem',
                  fontSize: '1rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            {/* City, Region & Country */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                  {copy.city} *
                </label>
                <input
                  type="text"
                  name="location.city"
                  value={formData.location.city}
                  onChange={handleInputChange}
                  placeholder={copy.city}
                  required
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '1rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                  {copy.region}
                </label>
                <input
                  type="text"
                  name="location.region"
                  value={formData.location.region}
                  onChange={handleInputChange}
                  placeholder={copy.region}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '1rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                  {copy.country}
                </label>
                <input
                  type="text"
                  name="location.country"
                  value={formData.location.country}
                  onChange={handleInputChange}
                  placeholder={copy.country}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '1rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </div>

            {/* Address */}
            <div>
              <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                {copy.fullAddress}
              </label>
              <input
                type="text"
                name="location.address"
                value={formData.location.address}
                onChange={handleInputChange}
                placeholder={copy.fullAddress}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.375rem',
                  fontSize: '1rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Image Gallery */}
            <div style={{ padding: '1.5rem', backgroundColor: '#f3f4f6', borderRadius: '0.375rem', marginTop: '1.5rem', marginBottom: '1.5rem', borderLeft: '4px solid #10b981' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#1f2937' }}>{copy.gallery}</h3>
                <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                  {formData.images.length} / {PRICING_TIERS.find(t => t.id === selectedTier)?.imageLimit || 1} {copy.imageCount}
                </span>
              </div>

              {/* Upload New Image */}
              {formData.images.length < (PRICING_TIERS.find(t => t.id === selectedTier)?.imageLimit || 1) && (
                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                    {copy.addImage}
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setUploadingImage(true);
                        try {
                          const cloudinaryUrl = await uploadImageToCloudinary(file);
                          const newImage = {
                            url: cloudinaryUrl,
                            caption: '',
                            order: formData.images.length,
                          };
                          setFormData(prev => ({
                            ...prev,
                            images: [...prev.images, newImage],
                            posterImage: prev.posterImage || cloudinaryUrl, // Set as poster if first image
                          }));
                        } catch (error) {
                          setError(copy.errors.imageUpload);
                          console.error('Image upload error:', error);
                        } finally {
                          setUploadingImage(false);
                        }
                      }
                    }}
                    disabled={uploadingImage}
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '2px dashed #d1d5db',
                      borderRadius: '0.375rem',
                      cursor: uploadingImage ? 'not-allowed' : 'pointer',
                      opacity: uploadingImage ? 0.6 : 1,
                    }}
                  />
                  {uploadingImage && (
                    <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: '#10b981' }}>
                      {copy.uploadingImage}
                    </p>
                  )}
                </div>
              )}

              {/* Image Gallery Display */}
              {formData.images.length > 0 && (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
                  gap: '1rem',
                }}>
                  {formData.images.map((image, index) => (
                    <div key={index} style={{
                      position: 'relative',
                      borderRadius: '0.375rem',
                      overflow: 'hidden',
                      backgroundColor: '#e5e7eb',
                      aspectRatio: '1',
                    }}>
                      <AppImage
                        src={image.url}
                        alt={`${copy.gallery} ${index + 1}`}
                        fill
                        sizes="200px"
                        className="w-full h-full object-cover"
                        objectFit="cover"
                        priority={false}
                      />
                      <div style={{
                        position: 'absolute',
                        top: 0,
                        right: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.7)',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '0 0 0 0.375rem',
                      }}>
                        <button
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              images: prev.images.filter((_, i) => i !== index),
                            }));
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'white',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            padding: 0,
                          }}
                          title={copy.removeImage}
                        >
                          ✕
                        </button>
                      </div>
                      {index === 0 && (
                        <div style={{
                          position: 'absolute',
                          top: '0.5rem',
                          left: '0.5rem',
                          backgroundColor: 'rgb(249, 115, 22)',
                          color: 'white',
                          padding: '0.25rem 0.5rem',
                          borderRadius: '0.25rem',
                          fontSize: '0.75rem',
                          fontWeight: '600',
                        }}>
                          {copy.featured}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {formData.images.length === 0 && (
                <div style={{
                  padding: '2rem',
                  textAlign: 'center',
                  color: '#6b7280',
                  backgroundColor: 'white',
                  borderRadius: '0.375rem',
                  border: '1px dashed #d1d5db',
                }}>
                  <p>{copy.noImages}</p>
                </div>
              )}
            </div>

            {/* Video Gallery Section */}
            <div style={{
              marginTop: '2rem',
              paddingTop: '1.5rem',
              borderTop: '1px solid #e5e7eb',
            }}>
              <div style={{ marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#1f2937' }}>{copy.videos}</h3>
                <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                  {formData.media.length} / {PRICING_TIERS.find(t => t.id === selectedTier)?.videoLimit || 0} {copy.videoCount}
                </span>
              </div>

              {/* Add Video URL */}
              {formData.media.length < (PRICING_TIERS.find(t => t.id === selectedTier)?.videoLimit || 0) && (
                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                    {copy.addVideo}
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.5rem' }}>
                    <input
                      type="url"
                      id="videoUrl"
                      placeholder={copy.videoUrlPlaceholder}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '1px solid #d1d5db',
                        borderRadius: '0.375rem',
                        fontSize: '1rem',
                        boxSizing: 'border-box',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const videoInput = document.getElementById('videoUrl') as HTMLInputElement;
                        if (videoInput?.value) {
                          const videoData = validateVideoUrl(videoInput.value);
                          
                          if (videoData) {
                            setFormData(prev => ({
                              ...prev,
                              media: [...prev.media, videoData],
                            }));
                            videoInput.value = '';
                          } else {
                            alert(copy.invalidVideoUrl);
                          }
                        }
                      }}
                      style={{
                        padding: '0.75rem 1.5rem',
                        backgroundColor: '#3b82f6',
                        color: 'white',
                        border: 'none',
                        borderRadius: '0.375rem',
                        cursor: 'pointer',
                        fontWeight: '600',
                        fontSize: '0.875rem',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {copy.addVideoButton}
                    </button>
                  </div>
                </div>
              )}

              {/* Video Gallery Display */}
              {formData.media.length > 0 && (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
                  gap: '1rem',
                }}>
                  {formData.media.map((video, index) => (
                    <div key={index} style={{
                      position: 'relative',
                      borderRadius: '0.375rem',
                      overflow: 'hidden',
                      backgroundColor: '#1f2937',
                      aspectRatio: '16/9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '2rem',
                    }}>
                      {video.platform === 'youtube' && '▶'}
                      {video.platform === 'facebook' && '📘'}
                      {video.platform === 'vimeo' && '▶'}
                      <div style={{
                        position: 'absolute',
                        top: 0,
                        right: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.7)',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '0 0 0 0.375rem',
                      }}>
                        <button
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              media: prev.media.filter((_, i) => i !== index),
                            }));
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'white',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            padding: 0,
                          }}
                          title={copy.removeVideo}
                        >
                          ✕
                        </button>
                      </div>
                      <div style={{
                        position: 'absolute',
                        top: '0.5rem',
                        left: '0.5rem',
                        backgroundColor: 'rgb(249, 115, 22)',
                        color: 'white',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '0.25rem',
                        fontSize: '0.65rem',
                        fontWeight: '600',
                        textTransform: 'uppercase',
                      }}>
                        {video.platform}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {formData.media.length === 0 && (PRICING_TIERS.find(t => t.id === selectedTier)?.videoLimit || 0) > 0 && (
                <div style={{
                  padding: '2rem',
                  textAlign: 'center',
                  color: '#6b7280',
                  backgroundColor: 'white',
                  borderRadius: '0.375rem',
                  border: '1px dashed #d1d5db',
                }}>
                  <p>{copy.noVideos}</p>
                </div>
              )}
            </div>

            {/* Poster & Banner Images (Legacy - kept for backward compatibility) */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                  {copy.posterImage}
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setUploadingImage(true);
                      try {
                        const cloudinaryUrl = await uploadImageToCloudinary(file);
                        setFormData(prev => ({ ...prev, posterImage: cloudinaryUrl }));
                      } catch (error) {
                        setError(copy.errors.posterUpload);
                        console.error('Poster image upload error:', error);
                      } finally {
                        setUploadingImage(false);
                      }
                    }
                  }}
                  disabled={uploadingImage}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '1rem',
                    boxSizing: 'border-box',
                  }}
                />
                {formData.posterImage && (
                  <AppImage
                    src={formData.posterImage}
                    alt={copy.posterImage}
                    width={150}
                    height={200}
                    style={{
                      marginTop: '0.5rem',
                      maxWidth: '100%',
                      maxHeight: '150px',
                      borderRadius: '0.375rem',
                    }}
                    objectFit="cover"
                    priority={false}
                  />
                )}
              </div>
              <div>
                <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                  {copy.bannerImage}
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setUploadingImage(true);
                      try {
                        const cloudinaryUrl = await uploadImageToCloudinary(file);
                        setFormData(prev => ({ ...prev, bannerImage: cloudinaryUrl }));
                      } catch (error) {
                        setError(copy.errors.bannerUpload);
                        console.error('Banner image upload error:', error);
                      } finally {
                        setUploadingImage(false);
                      }
                    }
                  }}
                  disabled={uploadingImage}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '1rem',
                    boxSizing: 'border-box',
                  }}
                />
                {formData.bannerImage && (
                  <AppImage
                    src={formData.bannerImage}
                    alt={copy.bannerImage}
                    width={600}
                    height={100}
                    style={{
                      marginTop: '0.5rem',
                      maxWidth: '100%',
                      maxHeight: '100px',
                      borderRadius: '0.375rem',
                    }}
                    objectFit="cover"
                    priority={false}
                  />
                )}
              </div>
            </div>

            {/* Ticketing Section */}
            <div style={{ marginTop: '2rem' }}>
              <h2 style={{ fontSize: '1.5rem', fontWeight: '600', marginBottom: '1rem', color: '#1f2937' }}>
                {copy.ticketing}
              </h2>

              {formData.ticketing.map((ticket, index) => (
                <div key={index} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: '1rem', marginBottom: '1rem', alignItems: 'flex-end' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151', fontSize: '0.875rem' }}>
                      {copy.ticketLabel}
                    </label>
                    <input
                      type="text"
                      value={ticket.label}
                      onChange={(e) => {
                        const newTicketing = [...formData.ticketing];
                        newTicketing[index].label = e.target.value;
                        setFormData(prev => ({ ...prev, ticketing: newTicketing }));
                      }}
                      placeholder={`${copy.ticketPresets.presale}, ${copy.ticketPresets.vip}, ${copy.ticketPresets.atTheGate}`}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '1px solid #d1d5db',
                        borderRadius: '0.375rem',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151', fontSize: '0.875rem' }}>
                      {copy.price}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={ticket.price}
                      onChange={(e) => {
                        const newTicketing = [...formData.ticketing];
                        newTicketing[index].price = parseFloat(e.target.value) || 0;
                        setFormData(prev => ({ ...prev, ticketing: newTicketing }));
                      }}
                      placeholder="0.00"
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '1px solid #d1d5db',
                        borderRadius: '0.375rem',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151', fontSize: '0.875rem' }}>
                      {copy.currency}
                    </label>
                    <select
                      value={ticket.currency}
                      onChange={(e) => {
                        const newTicketing = [...formData.ticketing];
                        newTicketing[index].currency = e.target.value;
                        setFormData(prev => ({ ...prev, ticketing: newTicketing }));
                      }}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '1px solid #d1d5db',
                        borderRadius: '0.375rem',
                        boxSizing: 'border-box',
                      }}
                    >
                      <option value="EUR">EUR</option>
                      <option value="USD">USD</option>
                      <option value="GBP">GBP</option>
                      <option value="XAF">XAF</option>
                    </select>
                  </div>
                  <div>
                    {formData.ticketing.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, ticketing: prev.ticketing.filter((_, i) => i !== index) }))}
                        style={{
                          padding: '0.75rem',
                          background: '#fee2e2',
                          color: '#dc2626',
                          border: 'none',
                          borderRadius: '0.375rem',
                          cursor: 'pointer',
                          fontWeight: '700',
                          fontSize: '1rem',
                          lineHeight: 1,
                        }}
                        title={copy.removeTicket}
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {/* Quick-add presets */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                {Object.values(copy.ticketPresets).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setFormData(prev => ({
                      ...prev,
                      ticketing: [...prev.ticketing, { label: preset, price: 0, currency: prev.ticketing[0]?.currency || 'EUR' }],
                    }))}
                    style={{
                      padding: '0.375rem 0.75rem',
                      background: '#eff6ff',
                      color: '#2563eb',
                      border: '1px solid #bfdbfe',
                      borderRadius: '999px',
                      cursor: 'pointer',
                      fontSize: '0.8125rem',
                      fontWeight: '500',
                    }}
                  >
                    + {preset}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setFormData(prev => ({
                  ...prev,
                  ticketing: [...prev.ticketing, { label: '', price: 0, currency: prev.ticketing[0]?.currency || 'EUR' }],
                }))}
                style={{
                  padding: '0.6rem 1.25rem',
                  background: '#f3f4f6',
                  color: '#374151',
                  border: '1px dashed #9ca3af',
                  borderRadius: '0.375rem',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '0.875rem',
                }}
              >
                + {copy.addTicketType}
              </button>
            </div>

            {/* Ticket URL */}
            <div style={{ marginTop: '1.5rem' }}>
              <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                {copy.ticketPurchaseLink}
              </label>
              <input
                type="url"
                name="ticketUrl"
                value={formData.ticketUrl}
                onChange={handleInputChange}
                placeholder={copy.ticketPurchaseLinkPlaceholder}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.375rem',
                  fontSize: '1rem',
                  boxSizing: 'border-box',
                }}
              />
              <p style={{ fontSize: '0.875rem', color: '#6b7280', marginTop: '0.5rem' }}>
                {copy.ticketPurchaseLinkHelp}
              </p>
            </div>

            {/* Organizer Info */}
            <div style={{ padding: '1.5rem', backgroundColor: '#f9fafb', borderRadius: '0.375rem', marginTop: '1.5rem', marginBottom: '1.5rem', borderLeft: '4px solid #2563eb' }}>
              <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '1rem', color: '#1f2937' }}>{copy.organizerInformation}</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151', fontSize: '0.875rem' }}>
                    {copy.organizerName}
                  </label>
                  <input
                    type="text"
                    name="organizer.name"
                    value={formData.organizer.name}
                    onChange={handleInputChange}
                    placeholder={copy.organizerNamePlaceholder}
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid #d1d5db',
                      borderRadius: '0.375rem',
                      fontSize: '1rem',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151', fontSize: '0.875rem' }}>
                    {copy.email}
                  </label>
                  <input
                    type="email"
                    name="organizer.email"
                    value={formData.organizer.email}
                    onChange={handleInputChange}
                    placeholder="contact@example.com"
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid #d1d5db',
                      borderRadius: '0.375rem',
                      fontSize: '1rem',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151', fontSize: '0.875rem' }}>
                    {copy.phone}
                  </label>
                  <input
                    type="tel"
                    name="organizer.phone"
                    value={formData.organizer.phone}
                    onChange={handleInputChange}
                    placeholder="+1234567890"
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid #d1d5db',
                      borderRadius: '0.375rem',
                      fontSize: '1rem',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151', fontSize: '0.875rem' }}>
                    {copy.website}
                  </label>
                  <input
                    type="url"
                    name="organizer.website"
                    value={formData.organizer.website}
                    onChange={handleInputChange}
                    placeholder="https://example.com"
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid #d1d5db',
                      borderRadius: '0.375rem',
                      fontSize: '1rem',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                {copy.description} *
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder={copy.descriptionPlaceholder}
                rows={6}
                required
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.375rem',
                  fontSize: '1rem',
                  boxSizing: 'border-box',
                  fontFamily: 'inherit',
                }}
              />
            </div>

            {/* Capacity */}
            <div>
              <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>
                {copy.capacity} *
              </label>
              <input
                type="number"
                name="capacity"
                value={formData.capacity}
                onChange={handleInputChange}
                placeholder={copy.capacityPlaceholder}
                min="1"
                required
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.375rem',
                  fontSize: '1rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Selected Plan Summary */}
            <div style={{
              padding: '1.5rem',
              backgroundColor: '#f3f4f6',
              borderRadius: '0.375rem',
              marginTop: '1rem',
            }}>
              <p style={{ color: '#374151', marginBottom: '0.5rem' }}>
                <strong>{copy.selectedPlan}:</strong> {copy.tiers[selectedTier].name}
              </p>
              <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>
                €{PRICING_TIERS.find(t => t.id === selectedTier)?.price} {copy.tiers[selectedTier].duration}
              </p>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '1rem',
                backgroundColor: loading ? '#d1d5db' : '#2563eb',
                color: 'white',
                border: 'none',
                borderRadius: '0.375rem',
                fontWeight: '600',
                fontSize: '1rem',
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s ease',
              }}
              onMouseEnter={(e) => {
                if (!loading) e.currentTarget.style.background = 'linear-gradient(135deg, #1e3a8a 0%, #000000 100%)';
              }}
              onMouseLeave={(e) => {
                if (!loading) e.currentTarget.style.background = 'linear-gradient(135deg, #1e40af 0%, #0f172a 100%)';
              }}
            >
              {loading ? copy.submitting : copy.submit}
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
