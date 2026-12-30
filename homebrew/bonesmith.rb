# Lives in the repository konradkjems/homebrew-tap as Formula/bonesmith.rb. Each release: new version in url, new sha256 of that file.
class Bonesmith < Formula
  desc "Skills for making games with a coding agent and the Bones engine"
  homepage "https://github.com/konradkjems/bonesmith"
  url "https://registry.npmjs.org/bonesmith/-/bonesmith-0.2.0.tgz"
  sha256 "0000000000000000000000000000000000000000000000000000000000000000"
  license "MIT"

  depends_on "node"

  def install
    libexec.install Dir["*"]
    chmod 0755, libexec/"bin/install.mjs"
    bin.install_symlink libexec/"bin/install.mjs" => "bonesmith"
  end

  test do
    system bin/"bonesmith"
    assert_path_exists testpath/".claude/skills/studio/SKILL.md"
  end
end
