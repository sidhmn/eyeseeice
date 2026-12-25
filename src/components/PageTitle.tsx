import type { ReactNode } from 'react';

/** Renders the page heading and sets the browser tab title. */
export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <>
      <title>{`${title} | EyeSeeICE`}</title>
      <h1>{children ?? title}</h1>
    </>
  );
}
