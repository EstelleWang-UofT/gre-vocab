interface ColumnHeaderProps {
  title: string;
  count: number;
  percentage: number;
}

export function ColumnHeader({ title, count, percentage }: ColumnHeaderProps) {
  return (
    <div className="column-header">
      <h2>{title}</h2>
      <p>
        {count.toLocaleString()} ({(percentage * 100).toFixed(1)}%)
      </p>
    </div>
  );
}
