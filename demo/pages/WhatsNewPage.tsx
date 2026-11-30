import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { Link } from "react-router-dom";
import {
  Badge, Card, CardActions, CardHeader, CardTitle, PageSection,
  SectionActions, SectionDescription, SectionHeader, SectionTitle,
} from "@nova-create-hub/components";
import release from "../data/current-release.json";
import { npmUrl } from "../docs/site-meta";
import { WHATS_NEW as COPY } from "./whats-new/labels";
import { RELEASE_PREVIEWS } from "./whats-new/Previews";
import "./whats-new/styles.css";

const GROUPS = Object.entries(COPY.groups).map(([id, title]) => ({
  id, title, entries: release.entries.filter((entry) => entry.group === id),
})).filter((group) => group.entries.length > 0);

export function WhatsNewPage() {
  return <>
    <PageSection className="whats-new__intro">
      <SectionHeader>
        <SectionTitle>{COPY.title} <Badge variant="brand">v{release.version}</Badge></SectionTitle>
        <SectionDescription>{COPY.description(release.series, release.baseline)}</SectionDescription>
        <SectionActions>
          <Badge variant="neutral">{COPY.unreleased}</Badge>
          <Link to="/docs/changelog" className="whats-new__link">{COPY.changelog}</Link>
          <a href={npmUrl} className="whats-new__link">{COPY.published(release.baseline)}</a>
        </SectionActions>
      </SectionHeader>
    </PageSection>
    {GROUPS.map((group) => <PageSection key={group.id}>
      <SectionHeader><SectionTitle>{group.title}</SectionTitle></SectionHeader>
      <div className="whats-new__grid">
        {group.entries.map((entry) => {
          const Preview = "preview" in entry
            ? Object.entries(RELEASE_PREVIEWS).find(([id]) => id === entry.preview)?.[1]
            : undefined;

          const wide = "wide" in entry && entry.wide;

          return <Card key={entry.id} id={entry.id} data-release-entry={entry.id}
            className={wide ? "whats-new__entry whats-new__entry--wide" : "whats-new__entry"}>
            <CardHeader>
              <CardTitle>{entry.title}</CardTitle>
              <CardActions><Link className="whats-new__link" to={`/docs/${entry.docs}`}>
                {COPY.docs}<ArrowUpRightIcon size={16} aria-hidden />
              </Link></CardActions>
            </CardHeader>
            <p className="whats-new__description">{entry.description}</p>
            {Preview ? <div className="whats-new__preview"><Preview /></div> : null}
          </Card>;
        })}
      </div>
    </PageSection>)}
  </>;
}
