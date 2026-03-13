import type { Metadata } from 'next';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { UploadZone } from '@/components/UploadZone';

export const metadata: Metadata = { title: 'Upload Save' };

export default async function UploadPage() {
  const session = await getSession();
  if (!session?.user) redirect('/login');

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="font-display text-4xl font-bold text-gold-light tracking-wide">
          Upload Save
        </h1>
        <p className="mt-1 text-parch/50 font-body italic">
          Share your Civilization V games with the community.
          Your file is parsed locally — only metadata and the raw save are sent.
        </p>
      </div>
      <UploadZone />
    </div>
  );
}
