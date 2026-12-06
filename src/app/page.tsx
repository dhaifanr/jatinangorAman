import MapExplorer from "@/components/MapExplorer";
import { computeDatasetFromResponses } from "@/lib/ahpTopsis";
import { getSurveyResponses } from "@/lib/surveyRepo";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { rows, source, warning } = await getSurveyResponses();
  const dataset = computeDatasetFromResponses(rows, source);

  return (
    <MapExplorer
      dataset={dataset}
      dataSource={source}
      dataWarning={warning}
    />
  );
}
