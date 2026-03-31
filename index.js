const { 
    Client, 
    GatewayIntentBits, 
    EmbedBuilder, 
    ActionRowBuilder, 
    ButtonBuilder, 
    ButtonStyle, 
    PermissionFlagsBits,
    ChannelType
} = require('discord.js');
const discordTranscripts = require('discord-html-transcripts');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});

// --- CONFIGURACIÓN DE IDS (VAGANCIA) ---
const LOGS_CHANNEL_ID = '1488314774943957002';
const CATEGORY_TICKETS_ID = '1488314160172372008';
const STAFF_ROLES = [
    '1211760228673257524',
    '1488315684227387433',
    '1444250151861354596'
];

client.once('ready', () => {
    console.log('==========================================');
    console.log(`🚀 VAGANCIA SUPPORT ONLINE: ${client.user.tag}`);
    console.log('==========================================');
});

// COMANDO PARA CREAR EL PANEL
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    if (message.content === '!ticket' && message.member.permissions.has(PermissionFlagsBits.Administrator)) {
        const embed = new EmbedBuilder()
            .setTitle('🎫 Centro de Soporte - La Vagancia')
            .setDescription(
                '¿Tienes algún problema o queja? Nuestro equipo está aquí para ayudarte.\n\n' +
                '**Reportes disponibles:**\n' +
                '> 👤 `Usuarios / Comportamiento` \n' +
                '> ⚖️ `Administración / Apelaciones` \n' +
                '> 🛠️ `Problemas Técnicos / Discord` \n\n' +
                '*Presiona el botón de abajo para iniciar una conversación privada.*'
            )
            .setColor('#0099ff')
            .setFooter({ text: 'Sistema de Soporte de Vagancia', iconURL: message.guild.iconURL() });

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('open_ticket')
                .setLabel('Abrir Ticket')
                .setEmoji('📩')
                .setStyle(ButtonStyle.Primary)
        );

        await message.channel.send({ embeds: [embed], components: [row] });
        await message.delete(); 
    }
});

// GESTIÓN DE TICKETS
client.on('interactionCreate', async (interaction) => {
    if (!interaction.isButton()) return;

    if (interaction.customId === 'open_ticket') {
        await interaction.deferReply({ ephemeral: true });

        const channel = await interaction.guild.channels.create({
            name: `🎫-${interaction.user.username}`,
            type: ChannelType.GuildText,
            parent: CATEGORY_TICKETS_ID,
            permissionOverwrites: [
                { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
                { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
                ...STAFF_ROLES.map(roleId => ({
                    id: roleId,
                    allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory]
                }))
            ]
        });

        const welcomeEmbed = new EmbedBuilder()
            .setTitle('✨ Ticket de Asistencia Privado')
            .setDescription(
                `Hola **${interaction.user.username}**, bienvenido al soporte de **Vagancia**.\n\n` +
                'Por favor, explica tu situación con el mayor detalle posible.\n' +
                'Nuestro equipo te responderá en este canal.'
            )
            .addFields(
                { name: '📌 Reglas', value: '• No spamear menciones.\n• Sé respetuoso con el Staff.\n• Adjunta pruebas si es necesario.' }
            )
            .setColor('#2b2d31')
            .setTimestamp();

        const closeButton = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('close_ticket')
                .setLabel('Cerrar Ticket')
                .setEmoji('🔒')
                .setStyle(ButtonStyle.Danger)
        );

        await channel.send({ 
            content: `||${interaction.user} | <@&${STAFF_ROLES[0]}>||`, 
            embeds: [welcomeEmbed], 
            components: [closeButton] 
        });

        await interaction.editReply({ content: `✅ Ticket creado con éxito: ${channel}` });
    }

    if (interaction.customId === 'close_ticket') {
        const channel = interaction.channel;
        const logChannel = client.channels.cache.get(LOGS_CHANNEL_ID);

        await interaction.reply({ content: '💾 **Guardando transcripción y cerrando...**' });

        const attachment = await discordTranscripts.createTranscript(channel, {
            limit: -1,
            fileName: `Vagancia-Transcript-${channel.name}.html`,
            saveImages: true,
            poweredBy: false
        });

        const logEmbed = new EmbedBuilder()
            .setTitle('📂 Registro de Soporte')
            .setColor('#ff4747')
            .addFields(
                { name: '👤 Usuario', value: `\`${channel.name.replace('🎫-', '')}\``, inline: true },
                { name: '🔒 Cerrado por', value: `\`${interaction.user.tag}\``, inline: true },
                { name: '⏰ Fecha', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: false }
            )
            .setFooter({ text: 'Vagancia Logs' });

        if (logChannel) {
            await logChannel.send({ embeds: [logEmbed], files: [attachment] });
        }

        setTimeout(() => channel.delete().catch(() => {}), 5000);
    }
});

client.login(process.env.TOKEN);