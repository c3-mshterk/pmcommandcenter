# C3 Content API Reference

Detailed API reference for Content operations. For common operations, see the main [SKILL.md](../SKILL.md).

---

## Read Methods — Full Reference

**`read()` vs `readEncoded()`:** `read()` returns decoded (uncompressed) binary content. `readEncoded()` returns the raw encoded buffer (e.g., still gzip-compressed if `contentEncoding` is set). Use `readEncoded()` when you need the original encoded bytes without decoding.

```javascript
content.read()                   // binary (decoded/uncompressed)
content.read(offset, len)        // partial binary
content.readEncoded()            // raw encoded content (e.g., still compressed)
content.readContentValue()       // as ContentValue

content.readString()             // entire string
content.readString(offset, len)  // partial string

content.readJson()               // parsed JSON
content.readJsonLines()          // stream<json>

content.readObj()                // single C3 Obj
content.readObj(FileObjsOperSpec.make({ serType: MyType }))
content.readObjs()               // stream<Obj>
content.readObjs(FileObjsOperSpec.make({ serType: MyType }))

content.readFirstLine()          // string
content.readLines()              // stream<string>

content.readCsvHeader()          // [string]
content.readCsvRows()            // stream<[string]>
```

## Stream-Based Reading

```javascript
content.stream()                 // ByteStream (decoded/uncompressed)
content.charStream()             // CharStream
content.encodedStream()          // ByteStream (raw, possibly compressed)
```

## Write Methods — Full Reference

```javascript
content.write(binary)
content.writeEncoded(binary)     // write raw encoded content
content.writeString(str)

content.writeStream(byteStream)
content.writeEncodedStream(byteStream)
content.writeInputStream(javaInputStream)
content.writeZipInputStream(zipInputStream)

content.writeObj(obj)
content.writeObj(obj, FileObjsOperSpec.make({ serType: MyType }))

content.writeObjs(stream)        // returns Pair<Content, int>
content.writeObjs(stream, FileObjsOperSpec.make({ serType: MyType }))

content.startWriteObjs(spec)     // returns Pair<Content, PushStream<Obj>>
```

## Push Streams (Writing)

When using push streams, use try-catch-finally to ensure the stream is always closed.

```javascript
// Byte push stream
var pair = content.pushStream()     // Pair<Content, BytePushStream>
var ps = pair.second
try {
    ps.write(data)
} finally {
    ps.close()
}

// Char push stream
var pair = content.charPushStream() // Pair<Content, CharPushStream>

// Encoded push stream (raw, no decoding)
var pair = content.encodedPushStream()
```

## Pattern Matching (grep)

```javascript
// Single pattern - returns first match
content.grep('error.*timeout')           // StringPatternMatch
content.grep(RegexPattern.compile('...')) // StringPatternMatch

// Multiple patterns with spec
content.grep([pattern1, pattern2], Content.GrepSpec.make({
    mode: 'FIRST_MATCH',  // or 'ALL_MATCHES'
    maxMatches: 100
}))  // Content.GrepResult
```

## Compression & Transcoding

```javascript
// Compress
content.compress(MediaType.GZIP)
content.compress(MediaType.GZIP, FileCompressSpec.make({
    deleteOriginal: false,
    destination: 'path/to/output.gz'
}))

// Uncompress
content.uncompress()
content.uncompress(FileCompressSpec.make({ ... }))

// Transcode (change content type and/or encoding)
content.transcode('text/plain; charset=iso-8859-1', MediaType.GZIP)
content.transcode(contentType, contentEncoding, FileCompressSpec.make({ ... }))
```

## Metadata Operations

```javascript
content.hasMetadata              // boolean - whether metadata has been read
content.readMetadata()           // read metadata if hasMetadata is false
content.refreshMetadata()        // force re-read (clears and re-reads)
content.guessMetadata()          // guess from extension if missing
content.clearMetadata()          // clear cached metadata

content.metadataFields()         // [string] - supported metadata fields
```

## Content State

```javascript
content.isReadOnly()             // true if content can't be modified
content.isWriteOnly()            // true if content can't be read
content.isEmpty()                // true if contentLength <= 0
```

## Content Creation

```javascript
Content.fromText('hello', 'text/plain', null)
Content.fromText('hello', 'text/plain', 'gzip')

Content.fromBinary(binary, 'application/octet-stream', null)
Content.fromBinary(binary, contentType, contentEncoding)

Content.fromStream(stream, contentType, contentEncoding)
Content.fromByteStream(byteStream, contentType, contentEncoding)
Content.fromCharStream(charStream, contentType, contentEncoding)

Content.fromLambda(() => binary)
Content.fromJavaResource('path/to/resource', true)
Content.fromJavaOutputStream(outputStream)

Content.readLocalFiles('file:///path/')  // [Content]
```

## Encoding / Decoding

```javascript
var binary = Content.encode('hello', 'text/plain', 'gzip')
var string = Content.decode(binary, 'text/plain', 'gzip')
```

## Content Concatenation

```javascript
var merged = content.concat(otherContent)
var merged = content.concat(binary)
```

## Type Inference and Serialization

```javascript
content.serType()                // infer serialization Type
content.serType(FileObjsOperSpec.make({ serType: MyType }))

content.transformSource(transformSpec, objsSpec)  // transform Source content

content.inferType(InferTypeSpec.make({ ... }))    // InferValueTypeResult
```

For detailed guidance on `transformSource` and `inferType` workflows, see the `c3-data-integration` skill.

## Avro / Parquet Schema

```javascript
content.avroParquetSchema(true)  // returns schema as JSON string
```

## OS Utilities (Unix-like)

```javascript
content.osGrep('pattern', ['-i'])
content.osSed('s/old/new/g', [])
content.osAwk('{print $1}', [])
content.osSort(['-n'])
content.osTSort([])
content.osUniq(['-c'])
content.osHead(['-n', '10'])
content.osTail(['-n', '20'])
content.osWc(['-l'])
content.osFold(['-w', '80'])
content.osExpand([])
content.osUnexpand([])

content.osCommands(['grep error', 'sort', 'uniq'])  // pipeline
```

## Hashing

```javascript
content.safeMd5()  // returns MD5 from metadata or computes it
content.cksum()    // (deprecated) Unix cksum
```

## Content Filtering

```javascript
content.filterContentLines((line) => line.toUpperCase())  // CharStream
```

## Null Content

```javascript
var nullContent = Content.nullContent()  // always empty, ignores writes
```

## Rendering

```javascript
content.toContentValue()  // read as ContentValue
```
