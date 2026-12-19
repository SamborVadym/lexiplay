/** The downloaded file's name, with the day in it. */
export const exportFileName = (now: Date): string => `sokeeable-data-${now.toISOString().slice(0, 10)}.json`;

/** Saves a blob as a file through the browser's download. */
export const downloadBlob = (fileName: string, blob: Blob, doc: Document = document): void => {
  const url = URL.createObjectURL(blob);
  const link = doc.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};

/** Saves the data as a JSON file through the browser's download. */
export const downloadJson = (fileName: string, data: unknown, doc: Document = document): void =>
  downloadBlob(fileName, new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), doc);
