// swift scripts/guest-cutout.swift <in> <out.png>: the people in a picture on a transparent ground, plus each face box on stdout.
// Runs on this Mac only (Vision). Faces are not altered; only the ground is removed.
import AppKit
import CoreImage
import Vision

let a = CommandLine.arguments
let url = URL(fileURLWithPath: a[1])
guard var img = CIImage(contentsOf: url, options: [.applyOrientationProperty: true]) else { fatalError("read") }
img = img.transformed(by: CGAffineTransform(translationX: -img.extent.minX, y: -img.extent.minY))
let h = VNImageRequestHandler(ciImage: img)
let faces = VNDetectFaceRectanglesRequest()
let fg = VNGenerateForegroundInstanceMaskRequest()
let person = VNGeneratePersonSegmentationRequest()
person.qualityLevel = .accurate
person.outputPixelFormat = kCVPixelFormatType_OneComponent8
try h.perform([faces, fg, person])
let ctx = CIContext()
let W = img.extent.width, H = img.extent.height
for f in faces.results ?? [] {
  let b = f.boundingBox
  print(Int(b.minX * W), Int((1 - b.maxY) * H), Int(b.width * W), Int(b.height * H))
}
var mask: CIImage
if a.count > 3, a[3] == "person" {
  mask = CIImage(cvPixelBuffer: person.results!.first!.pixelBuffer)
} else {
  let r = fg.results!.first!
  mask = CIImage(cvPixelBuffer: try r.generateScaledMaskForImage(forInstances: r.allInstances, from: h))
}
mask = mask.transformed(by: CGAffineTransform(scaleX: W / mask.extent.width, y: H / mask.extent.height))
let out = img.applyingFilter("CIBlendWithMask", parameters: [
  kCIInputBackgroundImageKey: CIImage(color: .clear).cropped(to: img.extent), kCIInputMaskImageKey: mask,
])
try ctx.writePNGRepresentation(of: out, to: URL(fileURLWithPath: a[2]), format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
