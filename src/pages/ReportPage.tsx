import { type ChangeEvent, type SubmitEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { MapPanel } from '../components/MapPanel';
import { PageTitle } from '../components/PageTitle';
import { ACCEPTED_TYPES, cleanPhoto, type CleanPhoto, PhotoError } from '../lib/photo';
import { type FieldErrors, LIMITS, type NewReport, type Pin, validateReport } from '../lib/reports';
import { SubmitError } from '../lib/submitReport';

export function ReportPage({ onSubmit }: { onSubmit: (report: NewReport) => Promise<void> }) {
  const navigate = useNavigate();
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [pin, setPin] = useState<Pin>();
  const pins = useMemo(() => (pin ? [{ ...pin, id: 'pin', label: 'Your pin' }] : []), [pin]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [photo, setPhoto] = useState<CleanPhoto>();
  const [photoError, setPhotoError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');

  const locationRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  // Identifies the newest file choice, so a slower earlier one can't replace it.
  const latestChoice = useRef(0);

  const onPage = useRef(true);

  useEffect(() => {
    onPage.current = true;
    return () => {
      onPage.current = false;
      latestChoice.current += 1;
    };
  }, []);

  function removePhoto() {
    latestChoice.current += 1;
    if (photo) URL.revokeObjectURL(photo.url);
    setPhoto(undefined);
    setPhotoError('');
    setProcessing(false);
  }

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    removePhoto();
    const choice = latestChoice.current;
    setProcessing(true);
    try {
      const cleaned = await cleanPhoto(file);
      if (choice === latestChoice.current) setPhoto(cleaned);
      else URL.revokeObjectURL(cleaned.url);
    } catch (error) {
      if (choice !== latestChoice.current) return;
      setPhotoError(
        error instanceof PhotoError ? error.message : 'Something went wrong with that photo.',
      );
    } finally {
      if (choice === latestChoice.current) {
        setProcessing(false);
        // Lets the user pick the same file again after an error or removal.
        input.value = '';
      }
    }
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (processing || sending) return;
    const report = { location: location.trim(), description: description.trim(), photo, pin };
    const found = validateReport(report);
    setErrors(found);
    if (found.location) locationRef.current?.focus();
    else if (found.description) descriptionRef.current?.focus();
    if (Object.keys(found).length > 0) return;

    setSendError('');
    setSending(true);
    try {
      await onSubmit(report);
      // Don't pull people back if they moved to another page while it was sending.
      if (onPage.current) navigate('/activity');
    } catch (error) {
      setSendError(
        error instanceof SubmitError ? error.message : 'Something went wrong. Try again.',
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <PageTitle title="Report a sighting" />
      <form onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="location">Location</label>
          <input
            id="location"
            ref={locationRef}
            value={location}
            maxLength={LIMITS.location}
            autoComplete="off"
            required
            aria-invalid={Boolean(errors.location)}
            aria-describedby={errors.location && 'location-error'}
            onChange={(event) => setLocation(event.target.value)}
          />
          {errors.location && (
            <p className="error" id="location-error">
              {errors.location}
            </p>
          )}
        </div>

        <div className="field" role="group" aria-labelledby="pin-label">
          <p className="label" id="pin-label">
            Map pin (optional)
          </p>
          <MapPanel openLabel="Choose on map" pins={pins} onPick={setPin} />
          <p role="status">
            {pin && `Pin set at ${pin.latitude}, ${pin.longitude}, rounded to about 100 meters.`}
          </p>
          {pin && (
            <button type="button" className="button secondary" onClick={() => setPin(undefined)}>
              Remove pin
            </button>
          )}
        </div>

        <div className="field">
          <label htmlFor="description">What did you see?</label>
          <textarea
            id="description"
            ref={descriptionRef}
            rows={4}
            value={description}
            maxLength={LIMITS.description}
            required
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description && 'description-error'}
            onChange={(event) => setDescription(event.target.value)}
          />
          {errors.description && (
            <p className="error" id="description-error">
              {errors.description}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="photo">Photo (optional)</label>
          <input
            id="photo"
            ref={fileRef}
            type="file"
            accept={ACCEPTED_TYPES.join(',')}
            aria-describedby="photo-hint photo-status"
            onChange={choosePhoto}
          />
          <p className="hint" id="photo-hint">
            JPG, PNG or WebP, up to 10 MB. Location data is removed from the photo.
          </p>
          <div id="photo-status" role="status">
            {processing && <p className="hint">Preparing photo…</p>}
            {photoError && <p className="error">{photoError}</p>}
          </div>
          {photo && (
            <div className="preview">
              <img src={photo.url} alt="Your selected photo" />
              <button
                type="button"
                className="button secondary"
                onClick={() => {
                  removePhoto();
                  fileRef.current?.focus();
                }}
              >
                Remove photo
              </button>
            </div>
          )}
        </div>

        <button className="button" type="submit" disabled={processing || sending}>
          {sending ? 'Sending…' : 'Submit report'}
        </button>
        <div role="alert">{sendError && <p className="error">{sendError}</p>}</div>
      </form>
    </>
  );
}
