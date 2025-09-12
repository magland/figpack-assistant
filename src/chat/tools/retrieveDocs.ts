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

const DOC_PAGES_URL = "https://flatironinstitute.github.io/figpack/doc-pages.json";

type DocPage = {
  title: string;
  url: string;
  sourceUrl: string;
  includeFromStart: boolean;
};

let cachedDocPages: DocPage[] | null = null;

const fetchDocPages = async (): Promise<DocPage[]> => {
  if (cachedDocPages) {
    return cachedDocPages;
  }

  try {
    const response = await fetch(DOC_PAGES_URL);
    if (!response.ok) {
      throw new Error(`Failed to fetch doc pages: ${response.statusText}`);
    }
    const docPages = (await response.json()).docPages as DocPage[];

    console.info('Doc pages:', docPages);
    if (!docPages) {
      throw new Error("Failed to load document pages");
    }
    if (typeof docPages !== "object") {
      throw new Error("Invalid document pages format");
    }
    if (!Array.isArray(docPages)) {
      throw new Error("Document pages is not an array");
    }
    if (docPages.length === 0) {
      throw new Error("No documents are currently available.");
    }

    cachedDocPages = docPages;
    return docPages;
  } catch (error) {
    console.error("Error fetching doc pages:", error);
    // Fallback to empty array if fetch fails
    return [];
  }
};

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
        const sourceUrl = await getSourceUrl(url);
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

const getSourceUrl = async (url: string): Promise<string> => {
  const docPages = await fetchDocPages();
  const doc = docPages.find((d) => d.url === url);
  if (!doc) throw new Error(`Unsupported URL: ${url}`);
  return doc.sourceUrl;
};

export const getDetailedDescription = async () => {
  const docPages = await fetchDocPages();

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
