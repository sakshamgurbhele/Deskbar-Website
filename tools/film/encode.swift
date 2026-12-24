// Turns pictures into films with the Mac's own encoder.   swiftc -O encode.swift -o encode
//   ... | encode master OUT.mov [ignored]           raw 1920 x 1080 pictures (red green blue alpha, bottom row first) -> ProRes, 60 a second
//   encode final MASTER.mov SOUND.wav OUT.mp4 WIDTH HEIGHT KBITS [AUDIO KBITS] [h264 | hevc]
//   encode compare MASTER.mov FILM                  how close it still is, picture by picture (in dB, 40 is very good)
//   encode frame FILM SECONDS OUT.png               one picture out of a film
//   encode info FILM
import AVFoundation
import AppKit
import VideoToolbox

let args = CommandLine.arguments, W = 1920, H = 1080
func fail(_ s: String) -> Never { FileHandle.standardError.write((s + "\n").data(using: .utf8)!); exit(1) }
func wait(_ f: @escaping () async throws -> Void) { let s = DispatchSemaphore(value: 0); Task { do { try await f() } catch { fail("\(error)") }; s.signal() }; s.wait() }
let colour: [String: Any] = [AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2, AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2]

func master(_ out: String) {
    let url = URL(fileURLWithPath: out); try? FileManager.default.removeItem(at: url)
    guard let w = try? AVAssetWriter(outputURL: url, fileType: .mov) else { fail("can't write \(out)") }
    let v = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.proRes422HQ, AVVideoWidthKey: W, AVVideoHeightKey: H, AVVideoColorPropertiesKey: colour])
    v.expectsMediaDataInRealTime = false
    let a = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: v, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H])
    w.add(v); w.startWriting(); w.startSession(atSourceTime: .zero)
    let size = W * H * 4, buf = UnsafeMutablePointer<UInt8>.allocate(capacity: size); var n = 0
    while true {
        var got = 0
        while got < size { let r = read(0, buf + got, size - got); if r <= 0 { break }; got += r }
        if got < size { if got > 0 { fail("half a picture at the end") }; break }
        while !v.isReadyForMoreMediaData { usleep(1500) }
        var pb: CVPixelBuffer?; CVPixelBufferPoolCreatePixelBuffer(nil, a.pixelBufferPool!, &pb)
        let p = pb!; CVPixelBufferLockBaseAddress(p, [])
        let d = CVPixelBufferGetBaseAddress(p)!.assumingMemoryBound(to: UInt8.self), row = CVPixelBufferGetBytesPerRow(p)
        DispatchQueue.concurrentPerform(iterations: 8) { k in
            for y in (H * k / 8)..<(H * (k + 1) / 8) {
                let s = buf + (H - 1 - y) * W * 4, o = d + y * row
                for x in 0..<W { o[x * 4] = s[x * 4 + 2]; o[x * 4 + 1] = s[x * 4 + 1]; o[x * 4 + 2] = s[x * 4]; o[x * 4 + 3] = 255 }
            }
        }
        CVPixelBufferUnlockBaseAddress(p, [])
        CVBufferSetAttachment(p, kCVImageBufferColorPrimariesKey, kCVImageBufferColorPrimaries_ITU_R_709_2, .shouldPropagate)
        CVBufferSetAttachment(p, kCVImageBufferTransferFunctionKey, kCVImageBufferTransferFunction_ITU_R_709_2, .shouldPropagate)
        CVBufferSetAttachment(p, kCVImageBufferYCbCrMatrixKey, kCVImageBufferYCbCrMatrix_ITU_R_709_2, .shouldPropagate)
        if !a.append(p, withPresentationTime: CMTime(value: CMTimeValue(n), timescale: 60)) { fail("picture \(n): \(String(describing: w.error))") }
        n += 1
    }
    v.markAsFinished(); w.endSession(atSourceTime: CMTime(value: CMTimeValue(n), timescale: 60))
    wait { await w.finishWriting() }
    if w.status != .completed { fail("\(String(describing: w.error))") }
    print("\(out): \(n) pictures")
}

func final(_ from: String, _ sound: String, _ out: String, _ ow: Int, _ oh: Int, _ kbits: Int, _ abits: Int, _ hevc: Bool) {
    let url = URL(fileURLWithPath: out); try? FileManager.default.removeItem(at: url)
    let film = AVURLAsset(url: URL(fileURLWithPath: from)), tune = AVURLAsset(url: URL(fileURLWithPath: sound))
    wait {
        let vt = try await film.loadTracks(withMediaType: .video)[0], length = try await film.load(.duration)
        let r = try AVAssetReader(asset: film), ro = AVAssetReaderTrackOutput(track: vt, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange, kCVPixelBufferWidthKey as String: ow, kCVPixelBufferHeightKey as String: oh])
        ro.alwaysCopiesSampleData = false; r.add(ro)
        let w = try AVAssetWriter(outputURL: url, fileType: .mp4); w.shouldOptimizeForNetworkUse = true
        var how: [String: Any] = [AVVideoAverageBitRateKey: kbits * 1000, AVVideoMaxKeyFrameIntervalKey: 120, AVVideoAllowFrameReorderingKey: true, AVVideoExpectedSourceFrameRateKey: 60, "DataRateLimits": [kbits * 1000 / 8 * 2, 1]]
        if hevc { how[AVVideoProfileLevelKey] = kVTProfileLevel_HEVC_Main_AutoLevel as String } else { how[AVVideoProfileLevelKey] = AVVideoProfileLevelH264HighAutoLevel; how[AVVideoH264EntropyModeKey] = AVVideoH264EntropyModeCABAC }
        let v = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: hevc ? AVVideoCodecType.hevc : AVVideoCodecType.h264, AVVideoWidthKey: ow, AVVideoHeightKey: oh, AVVideoColorPropertiesKey: colour, AVVideoCompressionPropertiesKey: how])
        v.expectsMediaDataInRealTime = false; w.add(v)
        var pairs: [(AVAssetReader, AVAssetReaderOutput, AVAssetWriterInput)] = [(r, ro, v)]
        if sound != "-" {
            let at = try await tune.loadTracks(withMediaType: .audio)[0], ar = try AVAssetReader(asset: tune)
            let ao = AVAssetReaderTrackOutput(track: at, outputSettings: [AVFormatIDKey: kAudioFormatLinearPCM, AVLinearPCMBitDepthKey: 16, AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false, AVLinearPCMIsNonInterleaved: false]); ar.add(ao); ar.timeRange = CMTimeRange(start: .zero, duration: length)
            let a = AVAssetWriterInput(mediaType: .audio, outputSettings: [AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 48000, AVNumberOfChannelsKey: 2, AVEncoderBitRateKey: abits * 1000]); w.add(a); pairs.append((ar, ao, a))
        }
        w.startWriting(); w.startSession(atSourceTime: .zero)
        let g = DispatchGroup()
        for (i, (reader, o, input)) in pairs.enumerated() {
            reader.startReading(); g.enter(); var done = false
            input.requestMediaDataWhenReady(on: DispatchQueue(label: "q\(i)")) {
                while input.isReadyForMoreMediaData && !done {
                    if let s = o.copyNextSampleBuffer() { if !input.append(s) { fail("\(String(describing: w.error))") } } else { done = true; input.markAsFinished(); g.leave() }
                }
            }
        }
        await withCheckedContinuation { c in g.notify(queue: .global()) { c.resume() } }
        w.endSession(atSourceTime: length); await w.finishWriting()
        if w.status != .completed { fail("\(String(describing: w.error))") }
    }
    let folder = url.deletingLastPathComponent()             // what the Mac leaves behind
    for f in (try? FileManager.default.contentsOfDirectory(atPath: folder.path)) ?? [] where f.hasPrefix(url.lastPathComponent + ".sb-") { try? FileManager.default.removeItem(at: folder.appendingPathComponent(f)) }
    info(out)
}

func compare(_ from: String, _ to: String) {
    wait {
        let b = AVURLAsset(url: URL(fileURLWithPath: to)), bt = try await b.loadTracks(withMediaType: .video)[0], size = try await bt.load(.naturalSize)
        func open(_ f: String) async throws -> (AVAssetReader, AVAssetReaderTrackOutput) {
            let a = AVURLAsset(url: URL(fileURLWithPath: f)), r = try AVAssetReader(asset: a), o = AVAssetReaderTrackOutput(track: try await a.loadTracks(withMediaType: .video)[0], outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange, kCVPixelBufferWidthKey as String: Int(size.width), kCVPixelBufferHeightKey as String: Int(size.height)])
            r.add(o); r.startReading(); return (r, o)
        }
        let (r1, x) = try await open(from), (r2, y) = try await open(to); var all: [(Double, Int)] = [], n = 0
        while let p = x.copyNextSampleBuffer(), let q = y.copyNextSampleBuffer(), let u = CMSampleBufferGetImageBuffer(p), let v = CMSampleBufferGetImageBuffer(q) {
            CVPixelBufferLockBaseAddress(u, .readOnly); CVPixelBufferLockBaseAddress(v, .readOnly); var sum = 0.0
            for plane in 0..<2 {
                let a = CVPixelBufferGetBaseAddressOfPlane(u, plane)!.assumingMemoryBound(to: UInt8.self), c = CVPixelBufferGetBaseAddressOfPlane(v, plane)!.assumingMemoryBound(to: UInt8.self), ra = CVPixelBufferGetBytesPerRowOfPlane(u, plane), rc = CVPixelBufferGetBytesPerRowOfPlane(v, plane); var s = 0
                for j in 0..<CVPixelBufferGetHeightOfPlane(u, plane) { for i in 0..<Int(size.width) { let d = Int(a[j * ra + i]) - Int(c[j * rc + i]); s += d * d } }
                sum += Double(s)
            }
            CVPixelBufferUnlockBaseAddress(u, .readOnly); CVPixelBufferUnlockBaseAddress(v, .readOnly)
            all.append((10 * log10(255 * 255 / max(1e-3, sum / (size.width * size.height * 1.5))), n)); n += 1
        }
        _ = (r1, r2); let s = all.sorted { $0.0 < $1.0 }
        print("\(to): \(n) pictures, on average \(String(format: "%.1f", all.reduce(0) { $0 + $1.0 } / Double(n))) dB, one in twenty below \(String(format: "%.1f", s[n / 20].0)), worst \(s.prefix(4).map { String(format: "%.1f at %.2f s", $0.0, Double($0.1) / 60) }.joined(separator: ", "))")
    }
}

func info(_ f: String) {
    let a = AVURLAsset(url: URL(fileURLWithPath: f))
    wait {
        let d = try await a.load(.duration).seconds, bytes = (try FileManager.default.attributesOfItem(atPath: f)[.size] as? Int) ?? 0
        var s = "\(f): \(String(format: "%.3f", d)) s, \(String(format: "%.2f", Double(bytes) / 1e6)) MB"
        for t in try await a.load(.tracks) { let (r, z, k) = try await (t.load(.estimatedDataRate), t.load(.naturalSize), t.load(.nominalFrameRate)); s += "; \(t.mediaType.rawValue) \(Int(r / 1000)) kbit/s" + (t.mediaType == .video ? " \(Int(z.width))x\(Int(z.height)) at \(k)" : "") }
        print(s)
    }
}

func frame(_ f: String, _ at: Double, _ out: String) {
    let g = AVAssetImageGenerator(asset: AVURLAsset(url: URL(fileURLWithPath: f))); g.requestedTimeToleranceBefore = .zero; g.requestedTimeToleranceAfter = .zero
    wait { let i = try await g.image(at: CMTime(seconds: at, preferredTimescale: 6000)).image; try NSBitmapImageRep(cgImage: i).representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: out)) }
}

switch args.count > 1 ? args[1] : "" {
case "master": master(args[2])
case "final": final(args[2], args[3], args[4], Int(args[5])!, Int(args[6])!, Int(args[7])!, args.count > 8 ? Int(args[8])! : 192, args.count > 9 && args[9] == "hevc")
case "compare": compare(args[2], args[3])
case "frame": frame(args[2], Double(args[3])!, args[4])
case "info": info(args[2])
default: fail("master, final, compare, frame or info")
}
