import base64, io, sys
from fontTools import subset
from fontTools.ttLib import TTFont

path, text = sys.argv[1], sys.stdin.read()
opts = subset.Options()
opts.flavor = "woff2"
opts.layout_features = ["kern", "liga", "calt", "locl"]
opts.name_IDs = []
opts.notdef_outline = True
font = TTFont(path)
s = subset.Subsetter(opts)
s.populate(text=text + " ")
s.subset(font)
buf = io.BytesIO()
font.flavor = "woff2"
font.save(buf)
sys.stdout.write(base64.b64encode(buf.getvalue()).decode())
