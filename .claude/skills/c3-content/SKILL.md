---
name: c3-content
description: Work with C3 Content API for reading, writing, and transforming content. Content is the abstract base for File and other content types. Use when reading/writing strings, binary, JSON, CSV, C3 objects, or when compressing/transcoding content. Also use when working with streams (ByteStream, CharStream, PushStream).
metadata:
  group:
    - common
  dependencies:
    - c3-filesystem
---

# C3 Content Operations

`Content` is the abstract base type for working with data in C3. `File` extends `Content` and adds file-system-specific operations. This skill covers Content-level operations that apply to both `Content` and `File`.

## Quick Reference

| Operation       | Method                                   |
| --------------- | ---------------------------------------- |
| Read string     | `content.readString()`                   |
| Read binary     | `content.read()`                         |
| Read JSON       | `content.readJson()`                     |
| Read C3 Obj     | `content.readObj()`                      |
| Read lines      | `content.readLines()`                    |
| Read CSV header | `content.readCsvHeader()`                |
| Read CSV rows   | `content.readCsvRows()`                  |
| Write string    | `content.writeString(str)`               |
| Write binary    | `content.write(bin)`                     |
| Write C3 Obj    | `content.writeObj(obj)`                  |
| Compress        | `content.compress(MediaType.GZIP, spec)` |
| Uncompress      | `content.uncompress(spec)`               |

## Read Operations

### Read String

```javascript
var str = content.readString();
var partial = content.readString(0, 100); // first 100 chars
```

**IMPORTANT:** Avoid using `readString` with increasing offset to read content in blocks. Use stream-based methods instead for large content.

### Read Binary

```javascript
var bin = content.read();
var partial = content.read(0, 1024); // first 1024 bytes
```

### Read JSON

```javascript
var json = content.readJson();
var jsonLines = content.readJsonLines().collect(); // stream of JSON objects
```

### Read C3 Objects

```javascript
var obj = content.readObj(); // single object (throws if more than one)
var objs = content.readObjs().collect(); // stream of objects

// With spec for type hint
var obj = content.readObj(FileObjsOperSpec.make({ serType: MyType }));
```

### Read CSV

```javascript
var header = content.readCsvHeader();
var rows = content.readCsvRows().collect(); // stream of [string] rows (first is header)
```

### Read Lines

```javascript
var firstLine = content.readFirstLine();
var lines = content.readLines().collect(); // stream of strings
```

### Stream-Based Reading (Preferred for Large Content)

```javascript
var byteStream = content.stream();
var charStream = content.charStream();
```

### Pattern Matching (grep)

If grep needs to be run multiple times on a small file, suggest the user download the file and run grep locally instead.

```javascript
var match = content.grep('error.*timeout')  // StringPatternMatch (first match)
var result = content.grep([pattern1, pattern2], Content.GrepSpec.make({ ... }))  // GrepResult
```

## Write Operations

### Write String

```javascript
content.writeString('hello world');
```

### Write Binary

```javascript
content.write(binaryData);
```

### Write C3 Objects

```javascript
content.writeObj(myObj);
content.writeObjs(objStream, FileObjsOperSpec.make({ serType: MyType }));
```

### Stream-Based Writing

When using `pushStream`, use try-catch-finally so the stream is always closed.

```javascript
var pair = content.pushStream(); // Pair<Content, BytePushStream>
var ps = pair.second;
try {
  ps.write(data);
} catch (e) {
  // handle error
} finally {
  ps.close();
}
```

For character streams:

```javascript
var pair = content.charPushStream(); // Pair<Content, CharPushStream>
```

## Compression & Transcoding

**compress / uncompress with FileCompressSpec:** Prompt the user whether to delete the original (`deleteOriginal`). Prompt whether to change the destination; if not specified, use the content's existing directory and the same base name with the appropriate extension (e.g. `.gz` for gzip).

```javascript
var spec = FileCompressSpec.make({
  deleteOriginal: false,
  destination: content.directoryUrl() + content.fileNameNoExt() + '.gz',
});
content.compress(MediaType.GZIP, spec);
content.uncompress(spec);
```

Simple compression (no spec):

```javascript
content.compress(MediaType.GZIP);
content.uncompress();
```

### Transcode

Change content type and/or encoding:

```javascript
content.transcode('text/plain; charset=iso-8859-1', MediaType.GZIP);
```

## Metadata Operations

```javascript
content.readMetadata(); // read metadata if not already loaded
content.refreshMetadata(); // force re-read metadata
content.guessMetadata(); // guess missing metadata from extension
content.clearMetadata(); // clear cached metadata
content.withMetadata(meta); // clone with new metadata
```

## Content Creation

```javascript
Content.fromText('hello', 'text/plain', null);
Content.fromBinary(binaryData, 'application/octet-stream', null);
Content.fromStream(stream, 'text/csv', null);
Content.fromByteStream(byteStream, 'application/json', 'gzip');
Content.fromCharStream(charStream, 'text/plain', null);
```

## Encoding / Decoding

```javascript
var bin = Content.encode('hello', 'text/plain', 'gzip');
var str = Content.decode(bin, 'text/plain', 'gzip');
```

## Additional Resources

- For file-specific operations (copy, move, delete, exists, presigned URLs, etc.), see the `c3-filesystem` skill
- For detailed API reference, see [references/api-reference.md](references/api-reference.md)
