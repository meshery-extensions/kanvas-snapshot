// TODO: import this from Sistent
const getUnit8ArrayForDesign = (design) => {
  // Encode as UTF-8 bytes, matching what Meshery UI sends and the server
  // reads back. Mapping each character through charCodeAt would keep only
  // the low 8 bits of its UTF-16 code unit, corrupting non-ASCII text.
  return Array.from(new TextEncoder().encode(design ?? ""));
};

if (require.main === module) {
  const pattern_file = getUnit8ArrayForDesign(process.env.pattern_file);
  console.dir(pattern_file, { maxArrayLength: null }); // necessary to override the default maxArrayLength of 100
}

module.exports = { getUnit8ArrayForDesign };
