import type { Report } from './reports';
import { server } from './server';

const PHOTO_LINK_SECONDS = 600;
const PAGE_SIZE = 50;

interface Row {
  id: string;
  location: string;
  description: string;
  created_at: string;
  photo_path: string | null;
  latitude: number | null;
  longitude: number | null;
}

async function request(path: string, init: RequestInit = {}) {
  const response = await fetch(`${server!.url}${path}`, {
    ...init,
    headers: { apikey: server!.key, 'content-type': 'application/json' },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`The server answered ${response.status}.`);
  return response.json();
}

/**
 * The newest published reports. Requests carry no sign-in, so the database returns only approved
 * reports that have not expired.
 */
export async function listPublished(): Promise<Report[]> {
  const rows: Row[] = await request(
    '/rest/v1/reports?select=id,location,description,created_at,photo_path,latitude,longitude' +
      `&order=created_at.desc&limit=${PAGE_SIZE}`,
  );
  const links = await createPhotoLinks(rows.flatMap((row) => row.photo_path ?? []));
  return rows.map((row) => {
    const url = row.photo_path && links.get(row.photo_path);
    return {
      id: row.id,
      location: row.location,
      description: row.description,
      createdAt: Date.parse(row.created_at),
      status: 'approved',
      ...(url && { photo: { url } }),
      ...(row.latitude !== null &&
        row.longitude !== null && { pin: { latitude: row.latitude, longitude: row.longitude } }),
    };
  });
}

/** A photo that fails is left out rather than hiding the reports. */
async function createPhotoLinks(paths: string[]): Promise<Map<string, string>> {
  const links = new Map<string, string>();
  if (paths.length === 0) return links;
  try {
    const signed: { path: string; signedURL: string | null }[] = await request(
      '/storage/v1/object/sign/report-photos',
      { method: 'POST', body: JSON.stringify({ expiresIn: PHOTO_LINK_SECONDS, paths }) },
    );
    for (const { path, signedURL } of signed)
      if (signedURL) links.set(path, `${server!.url}/storage/v1${signedURL}`);
  } catch {
    // Show the reports without photos.
  }
  return links;
}
