/** On Vercel without a server behind it, the site is a preview and nobody can sign in. */
export const PREVIEW = process.env.NEXT_PUBLIC_SITE_PREVIEW === "true";

/** Takes the place of the sign-in form on the preview website. */
export default function PreviewNote() {
  return (
    <div className="mx-auto w-full max-w-[380px] px-2 py-12">
      <h2 className="font-serif text-[44px] italic leading-[1.02] tracking-[-0.03em]">See it live</h2>
      <p className="mt-4 text-[17px] leading-relaxed text-stone-600">
        This website is a preview, so you cannot sign in here. The full Modano app is running at our open house stand.
      </p>
      <p className="mt-4 text-[17px] leading-relaxed text-stone-600">
        Come and try it: find your colours, put an outfit together, shop, and sell a piece of your own.
      </p>
    </div>
  );
}
