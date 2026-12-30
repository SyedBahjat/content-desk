import { useState } from 'react';

const MIN_WIDTH = 600; // narrower than this looks blurry across a LinkedIn or email column

export function ArticleImage({ url }: { url: string }) {
  const [size, setSize] = useState<{ width: number; height: number }>();
  const [isBroken, setIsBroken] = useState(false);
  if (isBroken) return null;
  const isUploaded = url.startsWith('data:'); // chosen by the marketer, kept in this browser
  const src = isUploaded ? url : `/api/image?url=${encodeURIComponent(url)}`;
  const name = isUploaded ? 'Your image' : 'Main image from the article';
  return (
    <figure className="article-image">
      <img
        src={src} alt={name}
        onLoad={(e) => setSize({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight })}
        onError={() => setIsBroken(true)}
      />
      <figcaption>
        <span>
          {name}{size && `, ${size.width} × ${size.height}`}
          {size && size.width < MIN_WIDTH && '. This is small and may look blurry when posted.'}
        </span>
        <a className="link" href={isUploaded ? src : `${src}&download=1`} download={isUploaded ? 'image.jpg' : true}>Download image</a>
      </figcaption>
    </figure>
  );
}
