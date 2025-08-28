/* eslint-disable @typescript-eslint/no-explicit-any */
import { ORFunctionDescription } from "../openRouterTypes";

export const toolFunction: ORFunctionDescription = {
  name: "retrieve_docs",
  description: "Retrieve content from a list of documents.",
  parameters: {
    type: "object",
    properties: {
      urls: {
        type: "array",
        items: {
          type: "string",
        },
        description: "List of document URLs to retrieve",
      },
    },
    required: ["urls"],
  },
};

type RetrieveDocsParams = {
  urls: string[];
};

export const docPages = [
  {
    title: "Figpack Overview",
    url: "https://flatironinstitute.github.io/figpack/index.html",
    sourceUrl:
      "https://flatironinstitute.github.io/figpack/_sources/index.md.txt",
    includeFromStart: true,
  },
  {
    title: "Installation",
    url: "https://flatironinstitute.github.io/figpack/installation.html",
    sourceUrl:
      "https://flatironinstitute.github.io/figpack/_sources/installation.md.txt",
    includeFromStart: true,
  },
  {
    title: "Quickstart",
    url: "https://flatironinstitute.github.io/figpack/quickstart.html",
    sourceUrl:
      "https://flatironinstitute.github.io/figpack/_sources/quickstart.md.txt",
    includeFromStart: true,
  },
  {
    title: "Tutorial",
    url: "https://flatironinstitute.github.io/figpack/tutorial.html",
    sourceUrl:
      "https://flatironinstitute.github.io/figpack/_sources/tutorial.md.txt",
    includeFromStart: true,
  },
  {
    title: "Show Function",
    url: "https://flatironinstitute.github.io/figpack/show_function.html",
    sourceUrl:
      "https://flatironinstitute.github.io/figpack/_sources/show_function.md.txt",
    includeFromStart: false,
  },
  {
    title: "Developer Guide",
    url: "https://flatironinstitute.github.io/figpack/developer_guide/index.html",
    sourceUrl:
      "https://flatironinstitute.github.io/figpack/_sources/developer_guide/index.md.txt",
    includeFromStart: false,
  },
  {
    title: "Spike Sorting Tutorial",
    url: "https://flatironinstitute.github.io/figpack/spike_sorting_tutorial.html",
    sourceUrl:
      "https://flatironinstitute.github.io/figpack/_sources/spike_sorting_tutorial.md.txt",
    includeFromStart: false,
  },
];

export const execute = async (
  params: RetrieveDocsParams,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _o: any
): Promise<string> => {
  const { urls } = params;

  try {
    // Fetch content for each URL
    const results = await Promise.all(
      urls.map(async (url) => {
        const sourceUrl = getSourceUrl(url);
        const response = await fetch(sourceUrl);
        if (!response.ok) {
          return { url, content: `Error: ${response.statusText}` };
        }
        const content = await response.text();
        return { url, content };
      })
    );

    return JSON.stringify(results, null, 2);
  } catch (error) {
    return JSON.stringify(
      { error: error instanceof Error ? error.message : "Unknown error" },
      null,
      2
    );
  }
};

const getSourceUrl = (url: string): string => {
  const doc = docPages.find((d) => d.url === url);
  if (!doc) throw new Error(`Unsupported URL: ${url}`);
  return doc.sourceUrl;
};

export const getDetailedDescription = async () => {
  const preloadedContent: { [url: string]: string } = {};
  for (const doc of docPages) {
    if (doc.includeFromStart) {
      try {
        const response = await fetch(doc.sourceUrl);
        if (response.ok) {
          preloadedContent[doc.url] = await response.text();
        } else {
          preloadedContent[
            doc.url
          ] = `Error fetching document: ${response.statusText}`;
        }
      } catch (error) {
        preloadedContent[doc.url] = `Error fetching document: ${
          error instanceof Error ? error.message : "Unknown error"
        }`;
      }
    }
  }
  const list: string[] = [];
  for (const doc of docPages) {
    const additionalInfo = doc.includeFromStart
      ? " (already included below)"
      : "";
    list.push(`- ${doc.title}: ${doc.url}${additionalInfo}`);
  }
  return `Retrieve content from a list of document URLs.

The tool first validates that all provided URLs are in the allowed list

The output is a JSON array where each element has the form:
{
  "url": "document URL",
  "content": "document content"
}

Here is the list of all available documents with descriptions:

${list.join("\n")}

Here are the contents of some of those documents which have been preloaded:

${docPages
  .filter((doc) => doc.includeFromStart)
  .map(
    (doc) =>
      `### ${doc.title}\n\n${doc.url}\n\n\`\`\`\n${
        preloadedContent[doc.url]
      }\n\`\`\``
  )
  .join("\n\n")}
`;
};

export const requiresPermission = false;
