// Keep the current form available until the separate enquiry Worker supports the new schema.
let guided = false;
try {
  const response = await fetch('/api/viewing-config', { cache: 'no-store' });
  if (response.ok) guided = (await response.json()).enquirySchemaVersion === 2;
} catch { /* Fall back to the existing form if the Worker is unavailable. */ }
await import(guided ? './app.js' : './app-legacy.js');
