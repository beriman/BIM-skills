using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;
using Autodesk.Revit.DB;
using Autodesk.Revit.DB.Visual;
using Autodesk.Revit.UI;
using Autodesk.Revit.UI.Events;

namespace BimRevitPilot
{
    public sealed class PilotApplication : IExternalApplication
    {
        private string root;
        private bool busy;
        private static readonly JavaScriptSerializer Json = new JavaScriptSerializer { MaxJsonLength = 262144 };
        private static readonly Regex Id = new Regex("^[0-9a-f]{64}$", RegexOptions.CultureInvariant);

        public Result OnStartup(UIControlledApplication app)
        {
            string configured = Environment.GetEnvironmentVariable("BIM_REVIT_PILOT_DIR");
            if (String.IsNullOrWhiteSpace(configured) || !Path.IsPathRooted(configured)) return Result.Succeeded;
            root = Path.GetFullPath(configured);
            if (Directory.Exists(root)) app.Idling += OnIdle;
            return Result.Succeeded;
        }

        public Result OnShutdown(UIControlledApplication app)
        {
            app.Idling -= OnIdle;
            return Result.Succeeded;
        }

        private void OnIdle(object sender, IdlingEventArgs args)
        {
            UIApplication ui = sender as UIApplication;
            if (busy || ui == null) return;
            string file = Directory.EnumerateFiles(root, "request-*.json").FirstOrDefault(candidate =>
            {
                string name = Path.GetFileNameWithoutExtension(candidate).Substring(8);
                return Id.IsMatch(name) && !File.Exists(Path.Combine(root, "running-" + name + ".json")) &&
                    !File.Exists(Path.Combine(root, "receipt-" + name + ".json"));
            });
            if (file == null) return;
            string id = Path.GetFileNameWithoutExtension(file).Substring(8);
            if (!Id.IsMatch(id)) return;
            string active = Path.Combine(root, "running-" + id + ".json");
            string receipt = Path.Combine(root, "receipt-" + id + ".json");
            if (File.Exists(active) || File.Exists(receipt)) return;
            busy = true;
            try
            {
                try { File.Move(file, active); }
                catch (IOException) { if (File.Exists(active) || File.Exists(receipt)) return; throw; }
                object result;
                try
                {
                    Envelope request = Read<Envelope>(active);
                    Envelope approval = Read<Envelope>(Path.Combine(root, "approve-" + id + ".json"));
                    Require(request.id == id && approval.id == id && request.payload != null &&
                        Sha(Encoding.UTF8.GetBytes(request.payload)) == id, "Approval or payload digest mismatch");
                    PilotInput input = Json.Deserialize<PilotInput>(request.payload);
                    result = Run(ui, id, input);
                }
                catch (Exception error)
                {
                    result = new { id, status = "failed", phase = "native_revit", error = error.ToString() };
                }
                string temporary = receipt + ".tmp";
                File.WriteAllText(temporary, Json.Serialize(result), new UTF8Encoding(false));
                File.Move(temporary, receipt);
            }
            finally { busy = false; }
        }

        private static T Read<T>(string file)
        {
            Require(new FileInfo(file).Length <= 262144, "Pilot envelope is too large");
            return Json.Deserialize<T>(File.ReadAllText(file));
        }

        private object Run(UIApplication ui, string id, PilotInput input)
        {
            Require(ui.Application.VersionNumber == "2024", "This build requires Revit 2024");
            Validate(input);
            string texturePath = Path.Combine(root, input.texture.sha256 + ".bmp");
            Require(new FileInfo(texturePath).Length <= 65536 &&
                Sha(File.ReadAllBytes(texturePath)) == input.texture.sha256, "Verified pilot bitmap is missing or changed");
            string rvt = Path.Combine(root, id + ".rvt");
            Require(!File.Exists(rvt), "Output RVT already exists");
            string wallId, viewId;
            Document document = ui.Application.NewProjectDocument(UnitSystem.Metric);
            try
            {
                using (Transaction transaction = new Transaction(document, "Create synthetic PDF pilot wall"))
                {
                    Require(transaction.Start() == TransactionStatus.Started, "Could not start native transaction");
                    try
                    {
                        Level level = Level.Create(document, Ft(3400));
                        level.Name = "BIM Pilot L02";
                        WallType wallType = CreateType(document, input, texturePath);
                        Wall wall = CreateWall(document, input, wallType, level);
                        View3D view = CreateView(document, input);
                        wallId = wall.UniqueId;
                        viewId = view.UniqueId;
                        document.Regenerate();
                        Inspect(document, wallId, input, texturePath);
                        Require(transaction.Commit() == TransactionStatus.Committed, "Native transaction did not commit");
                    }
                    catch
                    {
                        if (transaction.GetStatus() == TransactionStatus.Started) transaction.RollBack();
                        throw;
                    }
                }
                document.SaveAs(rvt, new SaveAsOptions { OverwriteExistingFile = false, Compact = true });
            }
            finally { document.Close(false); }

            Document reopened = ui.Application.OpenDocumentFile(rvt);
            object qa;
            string imagePrefix = Path.Combine(root, id + "-view");
            try
            {
                qa = Inspect(reopened, wallId, input, texturePath);
                View view = (View)reopened.GetElement(viewId);
                ImageExportOptions options = new ImageExportOptions {
                    ExportRange = ExportRange.SetOfViews, FilePath = imagePrefix,
                    HLRandWFViewsFileType = ImageFileType.PNG, ShadowViewsFileType = ImageFileType.PNG,
                    ZoomType = ZoomFitType.FitToPage, PixelSize = 1000,
                };
                options.SetViewsAndSheets(new List<ElementId> { view.Id });
                reopened.ExportImage(options);
            }
            finally { reopened.Close(false); }
            string image = Directory.EnumerateFiles(root, id + "-view*.png").FirstOrDefault();
            Require(image != null && new FileInfo(image).Length > 0, "Reopened model produced no view image");
            return new { id, status = "verified", engine = ui.Application.VersionBuild, rvt, image,
                reopened = true, qa, source = input.source };
        }

        private static void Validate(PilotInput input)
        {
            Require(input != null && input.schema == "bim-revit2024-synthetic-v1" && input.mark == "P1-A" &&
                input.layers != null && input.layers.Length == 3 && input.parameters != null && input.parameters.Length == 3 &&
                input.geometry != null && input.texture != null && input.source != null && input.source.Length == 12,
                "Unexpected pilot schema or scope");
            Geometry g = input.geometry;
            Require(g.startMm != null && g.endMm != null && g.startMm.Length == 2 && g.endMm.Length == 2 &&
                g.startMm.Concat(g.endMm).All(x => Math.Abs(x) < 10000) &&
                g.heightMm > 0 && g.heightMm < 10000 && g.widthMm > 0 && g.widthMm < 1000 &&
                Math.Abs(g.baseOffsetMm) < 1000 && g.locationLine == "wall_centerline" &&
                (input.side == "left" || input.side == "right") &&
                input.layers.All(layer => layer.thicknessMm > 0 && layer.thicknessMm < 1000 && layer.properties != null),
                "Out of bounds geometry");
            Require(input.layers.Select(row => row.function).SequenceEqual(new[] { "finish1", "insulation", "finish2" }) &&
                Near(input.layers.Sum(row => row.thicknessMm), g.widthMm) &&
                input.texture.assetId == "TX-P1" && Id.IsMatch(input.texture.sha256) &&
                input.texture.repeatWidthMm > 0 && input.texture.repeatWidthMm < 10000 &&
                input.texture.repeatHeightMm > 0 && input.texture.repeatHeightMm < 10000 &&
                input.texture.rotationDeg >= 0 && input.texture.rotationDeg < 360 &&
                input.source.All(row => row.revision == "02" && Id.IsMatch(row.sourceHash) && Id.IsMatch(row.cropHash)),
                "Geometry, texture or evidence falls outside the synthetic pilot contract");
            Require(input.parameters.Select(row => row.key).OrderBy(key => key).SequenceEqual(
                new[] { "assembly_code", "element_mark", "fire_rating" }) &&
                Parameter(input, "element_mark") == input.mark, "Unexpected parameter bindings");
            ColorFromHex(input.shadedColor);
            ColorFromHex(input.patternColor);
        }

        private static WallType CreateType(Document doc, PilotInput input, string texturePath)
        {
            WallType seed = new FilteredElementCollector(doc).OfClass(typeof(WallType)).Cast<WallType>()
                .First(candidate => candidate.Kind == WallKind.Basic);
            WallType type = (WallType)seed.Duplicate("BIM Pilot P1");
            MaterialFunctionAssignment[] functions = { MaterialFunctionAssignment.Finish1,
                MaterialFunctionAssignment.Insulation, MaterialFunctionAssignment.Finish2 };
            var layers = new List<CompoundStructureLayer>();
            for (int i = 0; i < input.layers.Length; i++)
            {
                Layer specification = input.layers[i];
                Material material = (Material)doc.GetElement(Material.Create(doc, "BIM Pilot Layer " + i));
                if (specification.properties.ContainsKey("gradeCode"))
                    material.MaterialClass = (string)specification.properties["gradeCode"];
                if (specification.properties.ContainsKey("densityKgM3"))
                {
                    using (var structural = new StructuralAsset("BIM Pilot Density", StructuralAssetClass.Generic))
                    {
                        structural.Density = UnitUtils.ConvertToInternalUnits(PropertyNumber(specification, "densityKgM3"),
                            UnitTypeId.KilogramsPerCubicMeter);
                        var set = PropertySetElement.Create(doc, structural);
                        material.SetMaterialAspectByPropertySet(MaterialAspect.Structural, set.Id);
                    }
                }
                if (i == 0)
                {
                    material.Color = ColorFromHex(input.shadedColor);
                    material.UseRenderAppearanceForShading = false;
                    using (var pattern = new FillPattern("BIM Pilot H-01", FillPatternTarget.Model,
                        FillPatternHostOrientation.ToHost, 0, Ft(100)))
                        material.SurfaceForegroundPatternId = FillPatternElement.Create(doc, pattern).Id;
                    material.SurfaceForegroundPatternColor = ColorFromHex(input.patternColor);
                    SetAppearance(doc, material, input.texture, texturePath);
                }
                layers.Add(new CompoundStructureLayer(Ft(specification.thicknessMm), functions[i], material.Id));
            }
            type.SetCompoundStructure(CompoundStructure.CreateSimpleCompoundStructure(layers));
            Set(type, BuiltInParameter.ALL_MODEL_TYPE_MARK, Parameter(input, "assembly_code"));
            Set(type, BuiltInParameter.FIRE_RATING, Parameter(input, "fire_rating") + " min");
            return type;
        }

        private static void SetAppearance(Document doc, Material material, Texture expected, string texturePath)
        {
            Asset generic = doc.Application.GetAssets(AssetType.Appearance)
                .First(asset => asset.FindByName(Generic.GenericDiffuse) is AssetPropertyDoubleArray4d);
            var element = AppearanceAssetElement.Create(doc, "BIM Pilot TX-P1", generic);
            material.AppearanceAssetId = element.Id;
            using (var edit = new AppearanceAssetEditScope(doc))
            {
                Asset asset = edit.Start(element.Id);
                var diffuse = (AssetPropertyDoubleArray4d)asset.FindByName(Generic.GenericDiffuse);
                diffuse.SetValueAsColor(new Color(255, 255, 255));
                if (diffuse.NumberOfConnectedProperties > 0) diffuse.RemoveConnectedAsset();
                diffuse.AddConnectedAsset("UnifiedBitmap");
                Asset bitmap = diffuse.GetSingleConnectedAsset();
                ((AssetPropertyString)bitmap.FindByName(UnifiedBitmap.UnifiedbitmapBitmap)).Value = texturePath;
                SetDistance(bitmap, UnifiedBitmap.TextureRealWorldScaleX, expected.repeatWidthMm);
                SetDistance(bitmap, UnifiedBitmap.TextureRealWorldScaleY, expected.repeatHeightMm);
                ((AssetPropertyDouble)bitmap.FindByName(UnifiedBitmap.TextureWAngle)).Value = expected.rotationDeg;
                edit.Commit(true);
            }
        }

        private static Wall CreateWall(Document doc, PilotInput input, WallType type, Level level)
        {
            Geometry g = input.geometry;
            var start = new XYZ(Ft(g.startMm[0]), Ft(g.startMm[1]), level.Elevation);
            var end = new XYZ(Ft(g.endMm[0]), Ft(g.endMm[1]), level.Elevation);
            Wall wall = Wall.Create(doc, Line.CreateBound(start, end), type.Id, level.Id,
                Ft(g.heightMm), Ft(g.baseOffsetMm), false, false);
            WallUtils.DisallowWallJoinAtEnd(wall, 0);
            WallUtils.DisallowWallJoinAtEnd(wall, 1);
            Set(wall, BuiltInParameter.ALL_MODEL_MARK, input.mark);
            doc.Regenerate();
            if (Side(start, end, wall.Orientation) != input.side) wall.Flip();
            return wall;
        }

        private static View3D CreateView(Document doc, PilotInput input)
        {
            ViewFamilyType type = new FilteredElementCollector(doc).OfClass(typeof(ViewFamilyType)).Cast<ViewFamilyType>()
                .First(item => item.ViewFamily == ViewFamily.ThreeDimensional);
            View3D view = View3D.CreateIsometric(doc, type.Id);
            view.Name = "BIM Pilot Realistic QA";
            view.DisplayStyle = DisplayStyle.Realistic;
            view.DetailLevel = ViewDetailLevel.Fine;
            XYZ target = new XYZ(Ft(1600), 0, Ft(4850));
            XYZ eye = new XYZ(Ft(5700), Ft(7500), Ft(7450));
            XYZ forward = (target - eye).Normalize();
            XYZ up = forward.CrossProduct(XYZ.BasisZ.CrossProduct(forward)).Normalize();
            view.SetOrientation(new ViewOrientation3D(eye, up, forward));
            return view;
        }

        private static object Inspect(Document doc, string wallId, PilotInput expected, string texturePath)
        {
            var wall = doc.GetElement(wallId) as Wall;
            Require(wall != null && Read(wall, BuiltInParameter.ALL_MODEL_MARK) == expected.mark, "Wall identity or Mark mismatch");
            Require(new FilteredElementCollector(doc).OfClass(typeof(Wall)).GetElementCount() == 1, "Unexpected wall count");
            var curve = ((LocationCurve)wall.Location).Curve;
            XYZ start = curve.GetEndPoint(0), end = curve.GetEndPoint(1);
            double x0 = Mm(start.X), y0 = Mm(start.Y), x1 = Mm(end.X), y1 = Mm(end.Y);
            double height = Mm(wall.get_Parameter(BuiltInParameter.WALL_USER_HEIGHT_PARAM).AsDouble());
            double offset = Mm(wall.get_Parameter(BuiltInParameter.WALL_BASE_OFFSET).AsDouble());
            var level = (Level)doc.GetElement(wall.LevelId);
            BoundingBoxXYZ bounds = wall.get_BoundingBox(null);
            double baseMm = Mm(bounds.Min.Z), topMm = Mm(bounds.Max.Z);
            string side = Side(start, end, wall.Orientation);
            Require(Near(x0, expected.geometry.startMm[0]) && Near(y0, expected.geometry.startMm[1]) &&
                Near(x1, expected.geometry.endMm[0]) && Near(y1, expected.geometry.endMm[1]) &&
                Near(height, expected.geometry.heightMm) && Near(offset, expected.geometry.baseOffsetMm) &&
                Near(Mm(level.Elevation), 3400) && Near(baseMm, 3400 + offset) &&
                Near(topMm, 3400 + offset + height) && side == expected.side &&
                wall.get_Parameter(BuiltInParameter.WALL_KEY_REF_PARAM).AsInteger() == 0 &&
                wall.get_Parameter(BuiltInParameter.WALL_STRUCTURAL_SIGNIFICANT).AsInteger() == 0,
                "Reopened wall location, constraints or bounds do not match the evidence: " + baseMm + " to " + topMm);

            WallType type = wall.WallType;
            string assembly = Read(type, BuiltInParameter.ALL_MODEL_TYPE_MARK);
            string fireRating = Read(type, BuiltInParameter.FIRE_RATING);
            Require(type.Kind == WallKind.Basic && Near(Mm(type.Width), expected.geometry.widthMm) &&
                assembly == Parameter(expected, "assembly_code") &&
                fireRating == Parameter(expected, "fire_rating") + " min", "Native wall type or parameters mismatch");
            var layers = type.GetCompoundStructure().GetLayers();
            Require(layers.Count == 3, "Native wall has an unexpected layer count");
            var checkedLayers = new List<object>();
            MaterialFunctionAssignment[] functions = { MaterialFunctionAssignment.Finish1,
                MaterialFunctionAssignment.Insulation, MaterialFunctionAssignment.Finish2 };
            for (int i = 0; i < layers.Count; i++)
            {
                Layer source = expected.layers[i];
                var layer = layers[i];
                var material = doc.GetElement(layer.MaterialId) as Material;
                Require(material != null && layer.Function == functions[i] && Near(Mm(layer.Width), source.thicknessMm),
                    "Native layer function, material or thickness mismatch");
                if (source.properties.ContainsKey("gradeCode"))
                    Require(material.MaterialClass == (string)source.properties["gradeCode"], "Native material grade mismatch");
                double? density = null;
                if (source.properties.ContainsKey("densityKgM3"))
                {
                    var structural = ((PropertySetElement)doc.GetElement(material.StructuralAssetId)).GetStructuralAsset();
                    density = UnitUtils.ConvertFromInternalUnits(structural.Density, UnitTypeId.KilogramsPerCubicMeter);
                    Require(Near(density.Value, PropertyNumber(source, "densityKgM3")), "Native material density mismatch");
                }
                checkedLayers.Add(new { material = material.UniqueId, thicknessMm = Mm(layer.Width),
                    function = layer.Function.ToString(), grade = material.MaterialClass, densityKgM3 = density });
            }
            var finish = (Material)doc.GetElement(layers[0].MaterialId);
            var pattern = (FillPatternElement)doc.GetElement(finish.SurfaceForegroundPatternId);
            Require(Hex(finish.Color) == expected.shadedColor && !finish.UseRenderAppearanceForShading &&
                Hex(finish.SurfaceForegroundPatternColor) == expected.patternColor &&
                pattern.GetFillPattern().Target == FillPatternTarget.Model && pattern.Name == "BIM Pilot H-01",
                "Native shaded color or surface pattern mismatch");
            Asset asset = ((AppearanceAssetElement)doc.GetElement(finish.AppearanceAssetId)).GetRenderingAsset();
            Asset texture = asset.FindByName(Generic.GenericDiffuse).GetSingleConnectedAsset();
            string bitmap = ((AssetPropertyString)texture.FindByName(UnifiedBitmap.UnifiedbitmapBitmap)).Value;
            double sx = GetDistance(texture, UnifiedBitmap.TextureRealWorldScaleX);
            double sy = GetDistance(texture, UnifiedBitmap.TextureRealWorldScaleY);
            double rotation = ((AssetPropertyDouble)texture.FindByName(UnifiedBitmap.TextureWAngle)).Value;
            Require(Path.GetFullPath(bitmap) == texturePath && Sha(File.ReadAllBytes(bitmap)) == expected.texture.sha256 &&
                Near(sx, expected.texture.repeatWidthMm) && Near(sy, expected.texture.repeatHeightMm) &&
                Near(rotation, expected.texture.rotationDeg), "Native texture path, bytes, scale or rotation mismatch");
            return new { wall = wallId, widthMm = Mm(type.Width), heightMm = height, baseOffsetMm = offset, baseMm, topMm,
                startMm = new[] { x0, y0 }, endMm = new[] { x1, y1 }, side, level = level.Name, assembly, fireRating,
                mark = Read(wall, BuiltInParameter.ALL_MODEL_MARK), layers = checkedLayers, shadedColor = Hex(finish.Color),
                pattern = pattern.Name, patternColor = Hex(finish.SurfaceForegroundPatternColor),
                textureHash = expected.texture.sha256, repeatWidthMm = sx, repeatHeightMm = sy, rotationDeg = rotation };
        }

        private static string Side(XYZ start, XYZ end, XYZ outward)
        {
            return (end - start).CrossProduct(outward).Z > 0 ? "left" : "right";
        }
        private static string Parameter(PilotInput input, string key) { return input.parameters.Single(row => row.key == key).value; }
        private static double PropertyNumber(Layer layer, string key) { return Convert.ToDouble(layer.properties[key], CultureInfo.InvariantCulture); }
        private static double Ft(double mm) { return UnitUtils.ConvertToInternalUnits(mm, UnitTypeId.Millimeters); }
        private static double Mm(double ft) { return UnitUtils.ConvertFromInternalUnits(ft, UnitTypeId.Millimeters); }
        private static bool Near(double a, double b) { return Math.Abs(a - b) <= 0.01; }
        private static void Require(bool check, string message) { if (!check) throw new InvalidOperationException(message); }
        private static string Sha(byte[] bytes)
        {
            using (var hash = SHA256.Create()) return BitConverter.ToString(hash.ComputeHash(bytes)).Replace("-", "").ToLowerInvariant();
        }
        private static Color ColorFromHex(string value)
        {
            Require(value != null && Regex.IsMatch(value, "^#[0-9A-F]{6}$"), "Invalid documented RGB color");
            return new Color(Convert.ToByte(value.Substring(1, 2), 16), Convert.ToByte(value.Substring(3, 2), 16),
                Convert.ToByte(value.Substring(5, 2), 16));
        }
        private static string Hex(Color c) { return String.Format("#{0:X2}{1:X2}{2:X2}", c.Red, c.Green, c.Blue); }
        private static void Set(Element element, BuiltInParameter id, string value)
        {
            Parameter parameter = element.get_Parameter(id);
            Require(parameter != null && parameter.StorageType == StorageType.String && !parameter.IsReadOnly &&
                parameter.Set(value), "Native parameter binding failed: " + id);
        }
        private static string Read(Element element, BuiltInParameter id) { return element.get_Parameter(id).AsString(); }
        private static void SetDistance(Asset bitmap, string key, double mm)
        {
            var property = (AssetPropertyDistance)bitmap.FindByName(key);
            property.Value = UnitUtils.Convert(mm, UnitTypeId.Millimeters, property.GetUnitTypeId());
        }
        private static double GetDistance(Asset bitmap, string key)
        {
            var property = (AssetPropertyDistance)bitmap.FindByName(key);
            return UnitUtils.Convert(property.Value, property.GetUnitTypeId(), UnitTypeId.Millimeters);
        }
    }

    public sealed class Envelope { public string id { get; set; } public string payload { get; set; } }
    public sealed class PilotInput
    {
        public string schema { get; set; } public string mark { get; set; } public string side { get; set; }
        public Geometry geometry { get; set; } public Layer[] layers { get; set; }
        public ParameterValue[] parameters { get; set; } public NativeEvidence[] source { get; set; }
        public string shadedColor { get; set; } public string patternColor { get; set; } public Texture texture { get; set; }
    }
    public sealed class Geometry
    {
        public double[] startMm { get; set; } public double[] endMm { get; set; }
        public double heightMm { get; set; } public double widthMm { get; set; } public double baseOffsetMm { get; set; }
        public string locationLine { get; set; }
    }
    public sealed class Layer
    {
        public string function { get; set; } public double thicknessMm { get; set; }
        public Dictionary<string, object> properties { get; set; }
    }
    public sealed class ParameterValue { public string key { get; set; } public string value { get; set; } }
    public sealed class Texture
    {
        public string assetId { get; set; } public string sha256 { get; set; }
        public double repeatWidthMm { get; set; } public double repeatHeightMm { get; set; } public double rotationDeg { get; set; }
    }
    public sealed class NativeEvidence
    {
        public string token { get; set; } public string sheet { get; set; } public string revision { get; set; }
        public string literal { get; set; } public string sourceHash { get; set; } public string cropHash { get; set; }
    }
}