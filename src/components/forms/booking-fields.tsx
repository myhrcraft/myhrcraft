/** Times are visible as radio buttons, grouped by day, so choosing one takes a single tap. */
export function BookingFields({ legend, days }: { legend: string; days: { day: string; times: { id: string; label: string }[] }[] }) {
  return (
    <fieldset>
      <legend className="label mb-2">{legend}</legend>
      <div className="space-y-3">
        {days.map((group) => (
          <div key={group.day}>
            <p className="mb-1.5 text-sm text-muted">{group.day}</p>
            <div className="flex flex-wrap gap-2">
              {group.times.map((time) => (
                <label
                  key={time.id}
                  className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-bg px-3 text-sm has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-2 has-focus-visible:outline-accent"
                >
                  <input type="radio" name="slotId" value={time.id} required className="sr-only" />
                  {time.label}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    </fieldset>
  );
}
