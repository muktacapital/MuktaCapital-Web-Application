interface PlaceholderPageProps {
  title: string;
}

// Layout ke andar dikhta hai. Asli page banne tak route test karne ke liye.
export default function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <div>
      <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{title}</h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        This page is under construction.
      </p>
    </div>
  );
}