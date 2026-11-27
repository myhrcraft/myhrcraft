import { deleteTrustItemAction, saveCohortAction, saveLogoAction, savePlanAction, saveSettingsAction, saveStatAction, saveTemplateAction, saveTestimonialAction } from "@/actions/admin";
import { CheckboxField, PageHeader, Panel } from "@/components/admin-ui";
import { TextArea, TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { db } from "@/lib/db";
import { formatDate, dhakaDay } from "@/lib/i18n";
import { requirePermission } from "@/lib/session";
import { getSettings, SETTING_KEYS, type SettingKey } from "@/lib/settings";

export const metadata = { title: "Site content" };

function DeleteButton({ id, kind }: { id: string; kind: string }) {
  return (
    <form action={deleteTrustItemAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="kind" value={kind} />
      <button type="submit" className="text-sm text-warn underline">Delete</button>
    </form>
  );
}

export default async function ContentAdmin() {
  await requirePermission("content.manage");
  const [settings, testimonials, logos, stats, plans, templates, cohorts, subscribers] = await Promise.all([
    getSettings(),
    db.testimonial.findMany({ orderBy: { sort: "asc" } }),
    db.clientLogo.findMany({ orderBy: { sort: "asc" } }),
    db.siteStat.findMany({ orderBy: { sort: "asc" } }),
    db.smePlan.findMany({ orderBy: { sort: "asc" } }),
    db.templateDoc.findMany({ orderBy: { createdAt: "asc" } }),
    db.challengeCohort.findMany({ orderBy: { startsOn: "desc" }, take: 12 }),
    db.subscriber.count({ where: { unsubscribedAt: null } }),
  ]);

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title="Site content" />
      <Panel title="Business details and prices">
        <form action={saveSettingsAction} className="grid gap-4 md:grid-cols-2">
          {(Object.keys(SETTING_KEYS) as SettingKey[]).map((key) => (
            <TextField key={key} id={`setting-${key}`} name={`setting_${key}`} label={SETTING_KEYS[key]} defaultValue={settings[key] ?? ""} />
          ))}
          <div className="md:col-span-2"><SubmitButton className="btn btn-primary btn-sm">Save details</SubmitButton></div>
        </form>
      </Panel>

      <Panel title="Testimonials">
        <p className="mb-3 text-sm text-muted">Use real quotes, with the person's permission. This section stays hidden on the site until at least one is published.</p>
        <ul className="mb-4 space-y-3">
          {testimonials.map((item) => (
            <li key={item.id} className="border border-line p-3">
              <form action={saveTestimonialAction} className="grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="id" value={item.id} />
                <TextArea id={`qe-${item.id}`} name="quoteEn" label="Quote (English)" rows={2} defaultValue={item.quoteEn} />
                <TextArea id={`qb-${item.id}`} name="quoteBn" label="Quote (Bangla)" rows={2} defaultValue={item.quoteBn} />
                <TextField id={`n-${item.id}`} name="name" label="Name" defaultValue={item.name} />
                <TextField id={`r-${item.id}`} name="role" label="Role" defaultValue={item.role} />
                <TextField id={`c-${item.id}`} name="company" label="Company" defaultValue={item.company ?? ""} />
                <TextField id={`s-${item.id}`} name="sort" type="number" label="Order" defaultValue={item.sort} />
                <CheckboxField name="published" label="Published" defaultChecked={item.published} />
                <SubmitButton className="btn btn-secondary btn-sm justify-self-start">Save</SubmitButton>
              </form>
              <div className="mt-2"><DeleteButton id={item.id} kind="testimonial" /></div>
            </li>
          ))}
        </ul>
        <form action={saveTestimonialAction} className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
          <input type="hidden" name="id" value="" />
          <TextArea name="quoteEn" label="New quote (English)" rows={2} required />
          <TextArea name="quoteBn" label="New quote (Bangla)" rows={2} />
          <TextField id="t-name" name="name" label="Name" required />
          <TextField name="role" label="Role" required />
          <TextField name="company" label="Company" />
          <TextField id="t-sort" name="sort" type="number" label="Order" defaultValue={testimonials.length + 1} />
          <CheckboxField name="published" label="Published" />
          <SubmitButton className="btn btn-primary btn-sm justify-self-start">Add testimonial</SubmitButton>
        </form>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Client logos">
          <p className="mb-3 text-sm text-muted">Only logos you have permission to show. Hidden until one is published.</p>
          <ul className="mb-3 divide-y divide-line">
            {logos.map((logo) => (
              <li key={logo.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>{logo.name} {logo.published ? <span className="tag tag-accent">Live</span> : <span className="tag">Draft</span>}</span>
                <DeleteButton id={logo.id} kind="logo" />
              </li>
            ))}
          </ul>
          <form action={saveLogoAction} className="grid gap-3">
            <input type="hidden" name="id" value="" />
            <TextField id="logo-name" name="name" label="Client name" required />
            <TextField name="imageUrl" type="url" label="Logo image URL" required hint="Upload it to your S3 bucket or CDN first." />
            <TextField id="logo-sort" name="sort" type="number" label="Order" defaultValue={logos.length + 1} />
            <CheckboxField name="published" label="Published" />
            <SubmitButton className="btn btn-primary btn-sm justify-self-start">Add logo</SubmitButton>
          </form>
        </Panel>
        <Panel title="Trust numbers">
          <p className="mb-3 text-sm text-muted">Use figures you can back up. Hidden until one is published.</p>
          <ul className="mb-3 divide-y divide-line">
            {stats.map((stat) => (
              <li key={stat.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>{stat.value} {stat.labelEn} {stat.published ? <span className="tag tag-accent">Live</span> : <span className="tag">Draft</span>}</span>
                <DeleteButton id={stat.id} kind="stat" />
              </li>
            ))}
          </ul>
          <form action={saveStatAction} className="grid gap-3">
            <input type="hidden" name="id" value="" />
            <TextField name="value" label="Number" required />
            <TextField name="labelEn" label="Label (English)" required />
            <TextField name="labelBn" label="Label (Bangla)" />
            <TextField name="sort" type="number" label="Order" defaultValue={stats.length + 1} />
            <CheckboxField name="published" label="Published" />
            <SubmitButton className="btn btn-primary btn-sm justify-self-start">Add number</SubmitButton>
          </form>
        </Panel>
      </div>

      <Panel title="SME monthly plans">
        <div className="space-y-3">
          {[...plans, null].map((plan) => (
            <details key={plan?.id ?? "new"} className="border border-line" open={!plan && plans.length === 0}>
              <summary className="cursor-pointer p-3 font-semibold">{plan ? `${plan.nameEn}, BDT ${plan.priceBdt}` : "Add a plan"} {plan && !plan.published && <span className="tag ms-1">Draft</span>}</summary>
              <form action={savePlanAction} className="grid gap-3 border-t border-line p-3 md:grid-cols-2">
                <input type="hidden" name="id" value={plan?.id ?? ""} />
                <TextField id={`pn-${plan?.id}`} name="nameEn" label="Name (English)" required defaultValue={plan?.nameEn} />
                <TextField id={`pb-${plan?.id}`} name="nameBn" label="Name (Bangla)" defaultValue={plan?.nameBn} />
                <TextField id={`pmin-${plan?.id}`} name="minHeadcount" type="number" min={0} label="From headcount" required defaultValue={plan?.minHeadcount} />
                <TextField id={`pmax-${plan?.id}`} name="maxHeadcount" type="number" min={0} label="To headcount (blank = no limit)" defaultValue={plan?.maxHeadcount ?? ""} />
                <TextField id={`pp-${plan?.id}`} name="priceBdt" type="number" min={0} label="Monthly price (BDT)" required defaultValue={plan?.priceBdt} />
                <TextField id={`ps-${plan?.id}`} name="sort" type="number" label="Order" defaultValue={plan?.sort ?? plans.length + 1} />
                <TextArea id={`pfe-${plan?.id}`} name="featuresEn" label="Features, one per line (English)" defaultValue={plan?.featuresEn.join("\n")} />
                <TextArea id={`pfb-${plan?.id}`} name="featuresBn" label="Features, one per line (Bangla)" defaultValue={plan?.featuresBn.join("\n")} />
                <CheckboxField name="published" label="Published" defaultChecked={plan?.published} />
                <SubmitButton className="btn btn-primary btn-sm justify-self-start">Save plan</SubmitButton>
              </form>
            </details>
          ))}
        </div>
      </Panel>

      <Panel title="30-day monthly batches">
        <ul className="mb-3 divide-y divide-line">
          {cohorts.map((cohort) => (
            <li key={cohort.id} className="py-2.5">
              <details>
                <summary className="cursor-pointer font-medium">{cohort.nameEn}, {formatDate("en", cohort.startsOn)}</summary>
                <form action={saveCohortAction} className="mt-2 grid gap-3 sm:grid-cols-2">
                  <input type="hidden" name="id" value={cohort.id} />
                  <TextField id={`cne-${cohort.id}`} name="nameEn" label="Name (English)" defaultValue={cohort.nameEn} />
                  <TextField id={`cnb-${cohort.id}`} name="nameBn" label="Name (Bangla)" defaultValue={cohort.nameBn} />
                  <TextField id={`cs-${cohort.id}`} name="startsOn" type="date" label="Starts on" defaultValue={dhakaDay(cohort.startsOn)} />
                  <TextField id={`cl-${cohort.id}`} name="liveUrl" type="url" label="Weekly Q&A link" defaultValue={cohort.liveUrl ?? ""} />
                  <TextField id={`cc-${cohort.id}`} name="communityUrl" type="url" label="Community group link" defaultValue={cohort.communityUrl ?? ""} />
                  <SubmitButton className="btn btn-secondary btn-sm justify-self-start">Save</SubmitButton>
                </form>
              </details>
            </li>
          ))}
        </ul>
        <form action={saveCohortAction} className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
          <input type="hidden" name="id" value="" />
          <TextField name="nameEn" label="New batch name (English)" required placeholder="January 2027 batch" />
          <TextField name="nameBn" label="Name (Bangla)" />
          <TextField name="startsOn" type="date" label="Starts on" required />
          <TextField name="liveUrl" type="url" label="Weekly Q&A link" />
          <TextField name="communityUrl" type="url" label="Community group link" />
          <SubmitButton className="btn btn-primary btn-sm justify-self-start">Add batch</SubmitButton>
        </form>
      </Panel>

      <Panel title="Downloadable templates">
        <div className="space-y-3">
          {[...templates, null].map((template) => (
            <details key={template?.id ?? "new"} className="border border-line">
              <summary className="cursor-pointer p-3 font-semibold">{template?.titleEn ?? "Add a template"} {template && !template.published && <span className="tag ms-1">Draft</span>}</summary>
              <form action={saveTemplateAction} className="grid gap-3 border-t border-line p-3 md:grid-cols-2">
                <input type="hidden" name="id" value={template?.id ?? ""} />
                <TextField id={`tte-${template?.id}`} name="titleEn" label="Title (English)" required defaultValue={template?.titleEn} />
                <TextField id={`ttb-${template?.id}`} name="titleBn" label="Title (Bangla)" defaultValue={template?.titleBn} />
                <TextArea id={`tde-${template?.id}`} name="descEn" label="Description (English)" rows={2} defaultValue={template?.descEn} />
                <TextArea id={`tdb-${template?.id}`} name="descBn" label="Description (Bangla)" rows={2} defaultValue={template?.descBn} />
                <TextArea id={`tbe-${template?.id}`} name="bodyEn" label="Content, Markdown (English)" rows={8} defaultValue={template?.bodyEn} />
                <TextArea id={`tbb-${template?.id}`} name="bodyBn" label="Content, Markdown (Bangla)" rows={8} defaultValue={template?.bodyBn} />
                <TextField id={`tsl-${template?.id}`} name="slug" label="URL slug (blank = from title)" defaultValue={template?.slug} />
                <CheckboxField name="published" label="Published" defaultChecked={template?.published} />
                <SubmitButton className="btn btn-primary btn-sm justify-self-start">Save template</SubmitButton>
              </form>
            </details>
          ))}
        </div>
      </Panel>

      <p className="text-sm text-muted">Newsletter subscribers: {subscribers}.</p>
    </div>
  );
}
