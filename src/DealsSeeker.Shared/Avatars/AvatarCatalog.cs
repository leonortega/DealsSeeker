namespace DealsSeeker.Shared.Avatars;

/// <summary>
/// A selectable preset avatar shown next to user authored content.
/// </summary>
public sealed record AvatarOption(string AvatarId, string Emoji);

public static class AvatarCatalog
{
    public const string DefaultAvatarId = "🙂";

    /// <summary>
    /// Every face emoji the avatar picker offers, human and animal faces
    /// included (ACCOUNT.PROFILE.AVATAR.001). The emoji is the avatar id, so it
    /// persists as-is on the profile and renders on every device. This list is
    /// mirrored by the client catalog in utils/avatars.ts.
    /// </summary>
    private static readonly string[] FaceEmojis =
    {
        "🙂", "😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣", "🥲",
        "😊", "😇", "🙃", "😉", "😌", "😍", "🥰", "😘", "😗", "😙",
        "😚", "😋", "😛", "😝", "😜", "🤪", "🤨", "🧐", "🤓", "😎",
        "🥸", "🤩", "🥳", "😏", "😒", "😞", "😔", "😟", "😕", "🙁",
        "☹️", "😣", "😖", "😫", "😩", "🥺", "😢", "😭", "😤", "😠",
        "😡", "🤬", "🤯", "😳", "🥵", "🥶", "😱", "😨", "😰", "😥",
        "😓", "🤗", "🤔", "🫣", "🤭", "🫢", "🫡", "🤫", "🫠", "🤥",
        "😶", "🫥", "😐", "🫤", "😑", "😬", "🙄", "😯", "😦", "😧",
        "😮", "😲", "🥱", "😴", "🤤", "😪", "😮‍💨", "😵", "😵‍💫", "🤐",
        "🥴", "🤢", "🤮", "🤧", "😷", "🤒", "🤕", "🤠", "😈", "👿",
        "👹", "👺", "🤡", "💩", "👻", "💀", "☠️", "👽", "👾", "🤖",
        "🎃",
        "😺", "😸", "😹", "😻", "😼", "😽", "🙀", "😿", "😾",
        "🙈", "🙉", "🙊",
        "🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯",
        "🦁", "🐮", "🐷", "🐸", "🐵", "🐔", "🐧", "🐦", "🐤", "🐣",
        "🐥", "🦆", "🦅", "🦉", "🦇", "🐺", "🐗", "🐴", "🦄", "🐝",
        "🐛", "🦋", "🐌", "🐞", "🐜", "🦟", "🦗", "🕷️", "🦂", "🐢",
        "🐍", "🦎", "🦖", "🦕", "🐙", "🦑", "🦐", "🦞", "🦀", "🐡",
        "🐠", "🐟", "🐬", "🐳", "🐋", "🦈", "🦭", "🐊", "🐅", "🐆",
        "🦓", "🦍", "🦧", "🐘", "🦛", "🦏", "🐪", "🐫", "🦒", "🦘",
        "🦬", "🐃", "🐂", "🐄", "🐎", "🐖", "🐏", "🐑", "🦙", "🐐",
        "🦌", "🐕", "🐩", "🦮", "🐈", "🐓", "🦃", "🦚", "🦜", "🦢",
        "🦩", "🕊️", "🐇", "🦝", "🦨", "🦡", "🦫", "🦦", "🦥", "🐁",
        "🐀", "🐿️", "🦔",
    };

    public static readonly IReadOnlyList<AvatarOption> Options =
        FaceEmojis.Select(emoji => new AvatarOption(emoji, emoji)).ToArray();

    /// <summary>Ids stored by earlier builds, normalized to the face they showed.</summary>
    private static readonly IReadOnlyDictionary<string, string> LegacyAvatarIds =
        new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["smile"] = "🙂",
            ["cat"] = "🐱",
            ["dog"] = "🐶",
            ["fox"] = "🦊",
            ["panda"] = "🐼",
            ["robot"] = "🤖",
            ["alien"] = "👽",
            ["ghost"] = "👻",
        };

    public static bool IsValid(string? avatarId) =>
        !string.IsNullOrWhiteSpace(avatarId) &&
        Options.Any(option => string.Equals(option.AvatarId, avatarId.Trim(), StringComparison.OrdinalIgnoreCase));

    public static string Normalize(string? avatarId)
    {
        if (IsValid(avatarId))
        {
            return avatarId!.Trim();
        }

        if (!string.IsNullOrWhiteSpace(avatarId) &&
            LegacyAvatarIds.TryGetValue(avatarId.Trim(), out var legacyEmoji))
        {
            return legacyEmoji;
        }

        return DefaultAvatarId;
    }
}
