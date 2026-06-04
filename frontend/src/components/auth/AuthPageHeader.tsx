// Title and description for auth pages.
type AuthPageHeaderProps = {
  title: string;
  description: React.ReactNode;
};

/** Shared heading block for sign-in, register, and email flows. */
export function AuthPageHeader({ title, description }: AuthPageHeaderProps) {
  // Render
  return (
    <div>
      <h2 className="font-display text-xl font-bold uppercase text-stone-900 dark:text-white">
        {title}
      </h2>
      <p className="text-sm text-muted">{description}</p>
    </div>
  );
}
